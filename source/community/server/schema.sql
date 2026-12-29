CREATE TABLE `letters` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`receipt` text NOT NULL,
	`envelope` text NOT NULL,
	`received` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `receipt_idx` ON `letters` (`receipt`);--> statement-breakpoint
CREATE INDEX `received_idx` ON `letters` (`received`);