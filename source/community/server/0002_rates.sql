CREATE TABLE `mail_limits` (
	`bucket` text PRIMARY KEY NOT NULL,
	`hits` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `mail_limits_expiry` ON `mail_limits` (`expires`);