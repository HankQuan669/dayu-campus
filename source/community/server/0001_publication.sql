ALTER TABLE `letters` ADD `decision` text DEFAULT 'sealed' NOT NULL;--> statement-breakpoint
ALTER TABLE `letters` ADD `revision` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `letters` ADD `changed` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `letters` ADD `publication` text;--> statement-breakpoint
ALTER TABLE `letters` ADD `dedup` text;--> statement-breakpoint
CREATE UNIQUE INDEX `dedup_idx` ON `letters` (`dedup`);--> statement-breakpoint
CREATE INDEX `decision_idx` ON `letters` (`decision`,`changed`);--> statement-breakpoint
CREATE INDEX `changed_idx` ON `letters` (`changed`);