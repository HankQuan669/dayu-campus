package main

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"
)

func TestPage(t *testing.T) {
	room := newRoom("127.0.0.1:7000", "192.168.17.9:7001", net.IPNet{IP: net.IPv4(192, 168, 17, 0).To4(), Mask: net.CIDRMask(24, 32)})
	req := httptest.NewRequest("GET", "http://"+room.peerAddr+"/", nil)
	req.RemoteAddr = "192.168.17.11:36090"
	req.Header.Set("Accept-Encoding", "gzip")
	response := httptest.NewRecorder()
	room.ServeHTTP(response, req)
	if response.Code != 200 || !bytes.Equal(response.Body.Bytes(), campus) {
		t.Fatal("未能取出内置校园")
	}
	if !strings.Contains(response.Header().Get("Content-Security-Policy"), "connect-src ws://"+room.peerAddr+";") {
		t.Fatal("未限制到本机房间")
	}
	gz, err := gzip.NewReader(response.Body)
	if err != nil {
		t.Fatal(err)
	}
	page, err := io.ReadAll(gz)
	gz.Close()
	if err != nil || !bytes.Contains(page, []byte("dayu-lan")) || bytes.Contains(page, []byte(room.ownerKey)) || bytes.Contains(page, []byte(room.peerKey)) {
		t.Fatal("页面内容异常")
	}
	for _, addr := range []string{"192.168.23.11:45000", "127.0.0.1:33000"} {
		req.RemoteAddr = addr
		w := httptest.NewRecorder()
		room.ServeHTTP(w, req)
		if w.Code != 403 {
			t.Fatal("其他网段应拒绝")
		}
	}
}

func TestRoom(t *testing.T) {
	room := newRoom("", "", net.IPNet{IP: net.IPv4(127, 0, 0, 0).To4(), Mask: net.CIDRMask(8, 32)})
	a := httptest.NewServer(room)
	defer a.Close()
	b := httptest.NewServer(room)
	defer b.Close()
	room.ownerAddr = a.Listener.Addr().String()
	room.peerAddr = b.Listener.Addr().String()
	connect := func(url, key string) *websocket.Conn {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		c, _, err := websocket.Dial(ctx, "ws"+url[4:]+"/bridge", &websocket.DialOptions{HTTPHeader: http.Header{"Origin": []string{url}}})
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { c.CloseNow() })
		if !send(c, "join", 0, key) {
			t.Fatal("未收到配对信息")
		}
		return c
	}
	get := func(c *websocket.Conn, op string) packet {
		msg, ok := read(c, 3*time.Second)
		if !ok || msg.Op != op {
			t.Fatalf("需要 %q，得到 %q", op, msg.Op)
		}
		return msg
	}
	owner := connect(a.URL, room.ownerKey)
	address := get(owner, "owner").Body
	key := strings.Split(address, "/")[1]
	if len(key) != 48 {
		t.Fatal("邀请长度不对")
	}
	client := connect(b.URL, key)
	id := get(owner, "enter").ID
	if msg := get(client, "guest"); msg.ID != id {
		t.Fatal("访客号不一致")
	}
	send(client, "data", 0, "临时同学")
	if msg := get(owner, "data"); msg.ID != id || msg.Body != "临时同学" {
		t.Fatal("房主未收到")
	}
	send(owner, "data", id, "欢迎")
	if msg := get(client, "data"); msg.Body != "欢迎" {
		t.Fatal("同学未收到")
	}
	send(owner, "rotate", 0, "")
	next := get(owner, "rotated").Body
	if next == key || len(next) != 48 {
		t.Fatal("邀请应当更换")
	}
	if msg := get(connect(b.URL, key), "bye"); msg.Body != "invalid" {
		t.Fatal("原来的邀请已失效")
	}
	key = next
	for i := 0; i < 4; i++ {
		get(connect(b.URL, key), "guest")
		get(owner, "enter")
	}
	if msg := get(connect(b.URL, key), "bye"); msg.Body != "full" {
		t.Fatal("房间人数限制")
	}
	owner.CloseNow()
	if msg := get(client, "bye"); msg.Body != "closed" {
		t.Fatal("房间应关闭")
	}
}

func TestPacket(t *testing.T) {
	out, _ := json.Marshal(packet{Op: "data", ID: 1, Body: "封闭测试"})
	if !bytes.Contains(out, []byte("封闭测试")) {
		t.Fatal("中文传输")
	}
}
