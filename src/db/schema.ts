import {
  pgTable,
  text,
  uuid,
  integer,
  boolean,
  timestamp,
  pgEnum,
  doublePrecision,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/**
 * Conventions used throughout this schema:
 * - `id` is a client-generatable UUID (not a serial), because WatermelonDB
 *   creates records offline and needs a stable ID before it ever reaches the server.
 * - Every synced table has `createdAt`, `updatedAt`, and `deletedAt` (soft delete).
 *   The sync `pull` endpoint uses `updatedAt`/`deletedAt` to know what changed
 *   since the client's last sync. Never hard-delete a synced row.
 * - `userId` nullable on `ingredients`/`recipes` distinguishes built-in (null)
 *   from user-created/custom (set) rows.
 */

// ---------- Enums ----------

export const scalingTypeEnum = pgEnum("scaling_type", [
  "linear",
  "sublinear",
  "fixed",
  "stepped",
]);

export const rotationTypeEnum = pgEnum("rotation_type", ["weekly", "monthly"]);

export const occasionModeEnum = pgEnum("occasion_mode", [
  "everyday",
  "special_occasion",
]);

export const mealTypeEnum = pgEnum("meal_type", [
  "breakfast",
  "lunch",
  "dinner",
  "snack",
]);

export const rangeTypeEnum = pgEnum("range_type", ["daily", "weekly"]);

// ---------- Users ----------

export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  defaultHouseholdSize: integer("default_household_size").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Ingredients & Alternatives ----------

export const ingredients = pgTable("ingredients", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id), // null = built-in/global
  name: text("name").notNull(),
  category: text("category"),
  isStaple: boolean("is_staple").notNull().default(false),
  purchaseUnit: text("purchase_unit"),
  purchaseUnitConversion: doublePrecision("purchase_unit_conversion"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const ingredientAlternatives = pgTable("ingredient_alternatives", {
  id: uuid("id").primaryKey(),
  ingredientId: uuid("ingredient_id").notNull().references(() => ingredients.id),
  alternativeIngredientId: uuid("alternative_ingredient_id")
    .notNull()
    .references(() => ingredients.id),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ---------- Recipes ----------

export const recipes = pgTable("recipes", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id), // null = built-in
  name: text("name").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  occasionType: occasionModeEnum("occasion_type").notNull().default("everyday"),
  defaultYieldServings: integer("default_yield_servings").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const recipeIngredients = pgTable("recipe_ingredients", {
  id: uuid("id").primaryKey(),
  recipeId: uuid("recipe_id").notNull().references(() => recipes.id),
  ingredientId: uuid("ingredient_id").notNull().references(() => ingredients.id),
  baseAmount: doublePrecision("base_amount").notNull(),
  unit: text("unit").notNull(),
  scalingType: scalingTypeEnum("scaling_type").notNull().default("linear"),
  rate: doublePrecision("rate"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ---------- Meal Plans ----------

export const mealPlans = pgTable("meal_plans", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  rotationType: rotationTypeEnum("rotation_type").notNull().default("weekly"),
  occasionMode: occasionModeEnum("occasion_mode").notNull().default("everyday"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const mealSlots = pgTable("meal_slots", {
  id: uuid("id").primaryKey(),
  mealPlanId: uuid("meal_plan_id").notNull().references(() => mealPlans.id),
  dayIndex: integer("day_index").notNull(),
  mealType: mealTypeEnum("meal_type").notNull(),
  headcountOverride: integer("headcount_override"),
  referenceLeftoverFromSlotId: uuid("reference_leftover_from_slot_id").references(
    (): AnyPgColumn => mealSlots.id
  ),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const mealSlotDishes = pgTable("meal_slot_dishes", {
  id: uuid("id").primaryKey(),
  mealSlotId: uuid("meal_slot_id").notNull().references(() => mealSlots.id),
  recipeId: uuid("recipe_id").notNull().references(() => recipes.id),
  yieldServingsOverride: integer("yield_servings_override"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ---------- Pantry ----------

export const pantryItems = pgTable("pantry_items", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  ingredientId: uuid("ingredient_id").notNull().references(() => ingredients.id),
  runningLow: boolean("running_low").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ---------- My Markets ----------

export const markets = pgTable("markets", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  notes: text("notes"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const marketTags = pgTable("market_tags", {
  id: uuid("id").primaryKey(),
  marketId: uuid("market_id").notNull().references(() => markets.id),
  label: text("label").notNull(),
  ingredientCategory: text("ingredient_category"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

// ---------- Grocery Lists ----------

export const groceryLists = pgTable("grocery_lists", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id),
  mealPlanId: uuid("meal_plan_id").notNull().references(() => mealPlans.id),
  rangeType: rangeTypeEnum("range_type").notNull().default("daily"),
  rangeStart: timestamp("range_start", { withTimezone: true }).notNull(),
  rangeEnd: timestamp("range_end", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const groceryListItems = pgTable("grocery_list_items", {
  id: uuid("id").primaryKey(),
  groceryListId: uuid("grocery_list_id").notNull().references(() => groceryLists.id),
  ingredientId: uuid("ingredient_id").notNull().references(() => ingredients.id),
  amount: doublePrecision("amount").notNull(),
  unit: text("unit").notNull(),
  checked: boolean("checked").notNull().default(false),
  substitutedWithIngredientId: uuid("substituted_with_ingredient_id").references(
    () => ingredients.id
  ),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});
