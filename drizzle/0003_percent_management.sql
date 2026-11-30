ALTER TABLE "user_settings" ADD COLUMN "daily_loss_limit_pct" double precision;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "daily_profit_goal_pct" double precision;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "stake_mode" text DEFAULT 'fixo' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "stake_pct" double precision;