// 同一 Wi-Fi 的临时校园。只读内置页面和本次同游通道，不挂载磁盘目录。
package main

import (
	"bufio"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/coder/websocket"
)

//go:embed campus.html.gz
var campus []byte

type connection struct {
	ip    net.IP
	mask  net.IPMask
	label string
}

func networks() []connection {
	var pick []connection
	adapters, _ := net.Interfaces()
	for _, a := range adapters {
		if a.Flags&net.FlagUp == 0 || a.Flags&net.FlagLoopback != 0 {
			continue
		}
		addresses, _ := a.Addrs()
		for _, addr := range addresses {
			if n, ok := addr.(*net.IPNet); ok && n.IP.To4() != nil && n.IP.IsPrivate() {
				pick = append(pick, connection{n.IP.To4(), n.Mask, a.Name})
			}
		}
	}
	return pick
}

func choose(list []connection) (connection, error) {
	if len(list) == 0 {
		return connection{}, errors.New("没找到内网。请先连接家庭 Wi-Fi，或连上同学的手机热点，再打开一次。")
	}
	if len(list) == 1 {
		return list[0], nil
	}
	fmt.Println("请选择同学也连着的网络。通常选 Wi-Fi 或以太网。")
	for i, c := range list {
		fmt.Printf("  %d. %s   %s\n", i+1, c.label, c.ip)
	}
	scanner := bufio.NewScanner(os.Stdin)
	for {
		fmt.Print("输入序号后按回车 > ")
		if !scanner.Scan() {
			return connection{}, errors.New("未选择网络。")
		}
		i, err := strconv.Atoi(strings.TrimSpace(scanner.Text()))
		if err == nil && i > 0 && i <= len(list) {
			return list[i-1], nil
		}
	}
}

func launch(url string) error {
	switch runtime.GOOS {
	case "windows":
		return exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start()
	case "darwin":
		return exec.Command("open", url).Start()
	default:
		return exec.Command("xdg-open", url).Start()
	}
}

func secret() string {
	b := make([]byte, 24)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

type room struct {
	ownerAddr, peerAddr, ownerKey, peerKey string
	subnet                                 net.IPNet
	mu                                     sync.Mutex
	owner                                  *websocket.Conn
	guests                                 map[int]*websocket.Conn
	next                                   int
	slots                                  chan struct{}
}

func newRoom(local, peer string, subnet net.IPNet) *room {
	return &room{ownerAddr: local, peerAddr: peer, ownerKey: secret(), peerKey: secret(),
		guests: make(map[int]*websocket.Conn), subnet: subnet, slots: make(chan struct{}, 12)}
}

func (s *room) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	remote := net.ParseIP(ip)
	local := r.Host == s.ownerAddr && remote.IsLoopback()
	if !local && (r.Host != s.peerAddr || !s.subnet.Contains(remote) || (!remote.IsPrivate() && !remote.IsLoopback())) {
		http.Error(w, "只能使用本次房间地址", http.StatusForbidden)
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	w.Header().Set("X-Frame-Options", "DENY")
	if r.Method != "GET" || r.URL.RawQuery != "" {
		http.NotFound(w, r)
		return
	}
	switch r.URL.Path {
	case "/":
		// 页面允许本房间的 WebSocket，其余请求不出机。无外部字体或图床依赖。
		w.Header().Set("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src ws://"+r.Host+"; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			w.Header().Set("Content-Encoding", "gzip")
			w.Write(campus)
			return
		}
		gz, err := gzip.NewReader(bytes.NewReader(campus))
		if err != nil {
			return
		}
		defer gz.Close()
		io.Copy(w, gz)
	case "/bridge":
		if r.Header.Get("Origin") != "http://"+r.Host {
			http.Error(w, "请从本次邀请打开校园", http.StatusForbidden)
			return
		}
		select {
		case s.slots <- struct{}{}:
			defer func() { <-s.slots }()
		default:
			http.Error(w, "房间繁忙", http.StatusTooManyRequests)
			return
		}
		s.upgrade(w, r, local)
	default:
		http.NotFound(w, r)
	}
}

type packet struct {
	Op   string
	ID   int
	Body string
}

func send(to *websocket.Conn, op string, id int, body string) bool {
	if to == nil {
		return false
	}
	b, _ := json.Marshal(packet{op, id, body})
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	return to.Write(ctx, websocket.MessageText, b) == nil
}
func read(c *websocket.Conn, timeout time.Duration) (packet, bool) {
	var m packet
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()
	typ, b, err := c.Read(ctx)
	ok := err == nil && typ == websocket.MessageText && json.Unmarshal(b, &m) == nil && len(m.Body) <= 4096
	return m, ok
}

func (s *room) upgrade(w http.ResponseWriter, r *http.Request, local bool) {
	c, err := websocket.Accept(w, r, nil)
	if err != nil {
		return
	}
	defer c.CloseNow()
	c.SetReadLimit(8192)
	hello, ok := read(c, 8*time.Second)
	if !ok || hello.Op != "join" {
		return
	}
	id := 0
	s.mu.Lock()
	host := s.owner
	if local && hello.Body == s.ownerKey && host == nil {
		s.owner = c
		s.peerKey = secret()
		host = c
	} else if !local && hello.Body == s.peerKey && host != nil {
		if len(s.guests) >= 5 {
			s.mu.Unlock()
			send(c, "bye", 0, "full")
			return
		}
		s.next++
		id = s.next
		s.guests[id] = c
	} else {
		s.mu.Unlock()
		send(c, "bye", 0, "invalid")
		return
	}
	invite := s.peerAddr + "/" + s.peerKey
	s.mu.Unlock()
	defer s.disconnect(c, id, host)
	if id == 0 {
		if !send(c, "owner", 0, invite) {
			return
		}
	} else {
		if !send(host, "enter", id, "") || !send(c, "guest", id, "") {
			return
		}
	}
	start, rate := time.Now(), 0
	for {
		p, ok := read(c, 100*time.Second)
		if !ok {
			return
		}
		if time.Since(start) > time.Second {
			start = time.Now()
			rate = 0
		}
		rate++
		if rate > 150 || id != 0 && rate > 40 {
			return
		}
		if p.Op == "alive" {
			continue
		}
		if id != 0 {
			if p.Op != "data" || !send(host, "data", id, p.Body) {
				return
			}
			continue
		}
		if p.Op == "rotate" {
			s.mu.Lock()
			if s.owner != c {
				s.mu.Unlock()
				return
			}
			s.peerKey = secret()
			next := s.peerKey
			s.mu.Unlock()
			if !send(c, "rotated", 0, next) {
				return
			}
			continue
		}
		s.mu.Lock()
		dst := s.guests[p.ID]
		s.mu.Unlock()
		if dst == nil {
			continue
		}
		switch p.Op {
		case "data":
			if !send(dst, "data", 0, p.Body) {
				dst.CloseNow()
			}
		case "end":
			dst.CloseNow()
		default:
			return
		}
	}
}

func (s *room) disconnect(c *websocket.Conn, id int, host *websocket.Conn) {
	s.mu.Lock()
	if id == 0 {
		s.owner = nil
		old := s.guests
		s.guests = make(map[int]*websocket.Conn)
		s.mu.Unlock()
		for _, g := range old {
			send(g, "bye", 0, "closed")
			g.CloseNow()
		}
		return
	}
	if s.guests[id] == c {
		delete(s.guests, id)
	}
	s.mu.Unlock()
	send(host, "exit", id, "")
}

func main() {
	verify := flag.Bool("loopback", false, "在两个本机回环地址运行浏览器测试，不公布到网络")
	flag.Parse()
	if err := run(*verify); err != nil {
		fmt.Println(err)
		if !*verify {
			fmt.Print("按回车键关闭。")
			bufio.NewReader(os.Stdin).ReadString('\n')
		}
		os.Exit(1)
	}
}

func run(verify bool) error {
	fmt.Println("大余中学 · 一起逛校园")
	var chosen connection
	if verify {
		chosen = connection{net.IPv4(127, 0, 0, 2), net.CIDRMask(8, 32), "test"}
	} else {
		var err error
		chosen, err = choose(networks())
		if err != nil {
			return err
		}
	}
	peer, err := net.Listen("tcp4", chosen.ip.String()+":0")
	if err != nil {
		return errors.New("未能打开局域网，请检查网络连接并重新启动。")
	}
	defer peer.Close()
	local, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return errors.New("未能启动本机房间。")
	}
	defer local.Close()
	ip := chosen.ip.To4()
	room := newRoom(local.Addr().String(), peer.Addr().String(), net.IPNet{IP: ip.Mask(chosen.mask), Mask: chosen.mask})
	ownerURL := "http://" + room.ownerAddr + "/#old/meet/" + room.ownerKey
	server := http.Server{Handler: room, ReadHeaderTimeout: 5 * time.Second, IdleTimeout: 15 * time.Second, WriteTimeout: 45 * time.Second, MaxHeaderBytes: 16 << 10}
	done := make(chan error, 2)
	for _, listener := range []net.Listener{local, peer} {
		go func(l net.Listener) { done <- server.Serve(l) }(listener)
	}
	if verify {
		fmt.Println("LOCAL-QA", ownerURL)
	} else {
		fmt.Println("已选择", chosen.label, "·", ip)
		fmt.Println("请只在信任的家庭 Wi-Fi 或手机热点下同游。本地连接使用明文。")
		fmt.Println("① 在浏览器里选「打开房间」，将显示的二维码给同学扫。")
		fmt.Println("② 游戏时保持这个窗口打开。结束后关掉窗口即可。")
		fmt.Println("如果浏览器没弹出，请自己打开下方房主链接。请勿把房主链接发给同学。")
		fmt.Println(ownerURL)
		_ = launch(ownerURL)
	}
	return <-done
}
