CREATE TABLE `stamps` (
	`number` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`journey` text NOT NULL,
	`nickname` text NOT NULL,
	`folded` text NOT NULL,
	`details` text NOT NULL,
	`created` integer NOT NULL,
	`device` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_per_spotter` ON `stamps` (`journey`,`folded`);--> statement-breakpoint
CREATE INDEX `recent_stamps` ON `stamps` (`created`);--> statement-breakpoint
CREATE INDEX `device_stamps` ON `stamps` (`device`,`created`);