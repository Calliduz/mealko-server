export interface MockUser {
  uid: string;
  email: string;
  name: string;
  defaultHouseholdSize: number;
}

export const mockUsers: MockUser[] = [
  {
    uid: 'mock-user-1',
    email: 'alice@mealko.com',
    name: 'Alice Meal Planner',
    defaultHouseholdSize: 2,
  },
  {
    uid: 'mock-user-2',
    email: 'bob@mealko.com',
    name: 'Bob Meal Planner',
    defaultHouseholdSize: 4,
  },
  {
    uid: 'mock-user-3',
    email: 'charlie@mealko.com',
    name: 'Charlie Meal Planner',
    defaultHouseholdSize: 1,
  },
];
