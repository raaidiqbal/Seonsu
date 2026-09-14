CREATE TABLE `users` (
  `id` text PRIMARY KEY NOT NULL,
  `email` text NOT NULL,
  `display_name` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `recovery_programs` (
  `id` text PRIMARY KEY NOT NULL,
  `user_id` text NOT NULL,
  `protocol_id` text NOT NULL,
  `protocol_version` text NOT NULL,
  `injury` text NOT NULL,
  `side` text NOT NULL,
  `sport` text NOT NULL,
  `phase_index` integer DEFAULT 1 NOT NULL,
  `started_at` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ux_recovery_programs_user_id` ON `recovery_programs` (`user_id`);
--> statement-breakpoint
CREATE TABLE `check_ins` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `program_id` text NOT NULL,
  `entry_date` text NOT NULL,
  `pain` integer NOT NULL,
  `swelling` text NOT NULL,
  `confidence` integer NOT NULL,
  `note` text DEFAULT '' NOT NULL,
  `response_level` text NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`program_id`) REFERENCES `recovery_programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ux_check_ins_program_date` ON `check_ins` (`program_id`,`entry_date`);
--> statement-breakpoint
CREATE TABLE `exercise_completions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `program_id` text NOT NULL,
  `exercise_id` text NOT NULL,
  `completed_date` text NOT NULL,
  `completed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`program_id`) REFERENCES `recovery_programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ux_exercise_completion` ON `exercise_completions` (`program_id`,`exercise_id`,`completed_date`);
--> statement-breakpoint
CREATE INDEX `idx_exercise_completions_program_date` ON `exercise_completions` (`program_id`,`completed_date`);
--> statement-breakpoint
CREATE TABLE `milestone_completions` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `program_id` text NOT NULL,
  `phase_index` integer NOT NULL,
  `milestone_index` integer NOT NULL,
  `completed` integer DEFAULT false NOT NULL,
  `updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`program_id`) REFERENCES `recovery_programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `ux_milestone_completion` ON `milestone_completions` (`program_id`,`phase_index`,`milestone_index`);
--> statement-breakpoint
CREATE INDEX `idx_milestones_program_phase` ON `milestone_completions` (`program_id`,`phase_index`);
--> statement-breakpoint
CREATE TABLE `audit_events` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `program_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `event_type` text NOT NULL,
  `metadata_json` text DEFAULT '{}' NOT NULL,
  `created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
  FOREIGN KEY (`program_id`) REFERENCES `recovery_programs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_audit_events_program_created` ON `audit_events` (`program_id`,`created_at`);
--> statement-breakpoint
PRAGMA optimize;
