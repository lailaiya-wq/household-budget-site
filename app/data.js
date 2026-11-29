// Hearth — seed data for the Rivera household, November 2026.
// Every figure below is invented demo content written for this site.
// November totals (checked by scripts/verify-data.mjs at build time):
//   income  $10,450.00   expenses $3,769.31   saved $6,680.69

export const SEED = {
  household: {
    name: 'The Rivera Household',
    members: [
      { name: 'Ana Rivera', role: 'Nurse — salary' },
      { name: 'Ben Rivera', role: 'Software engineer — salary' },
      { name: 'Milo Rivera', role: 'Age 7 — piano & school' },
      { name: 'Biscuit', role: 'The cat' },
    ],
    month: 'November 2026',
    currency: 'USD',
  },

  categories: [
    { id: 'groceries', label: 'Groceries', color: '#2e5d43', budget: 700 },
    { id: 'dining', label: 'Dining Out', color: '#c96f3f', budget: 350 },
    { id: 'transport', label: 'Transport', color: '#4a7fa5', budget: 320 },
    { id: 'housing', label: 'Housing', color: '#7a5c3e', budget: 1850 },
    { id: 'utilities', label: 'Utilities', color: '#8a6d9b', budget: 240 },
    { id: 'health', label: 'Health', color: '#b8455a', budget: 180 },
    { id: 'entertainment', label: 'Entertainment', color: '#d9a441', budget: 200 },
    { id: 'shopping', label: 'Shopping', color: '#5b8c5a', budget: 400 },
    { id: 'education', label: 'Education', color: '#3f6d6b', budget: 150 },
    { id: 'pets', label: 'Pets', color: '#a26769', budget: 90 },
    { id: 'personal', label: 'Personal Care', color: '#9c7b4f', budget: 120 },
    { id: 'subscriptions', label: 'Subscriptions', color: '#6b7c93', budget: 85 },
  ],

  // kind: 'income' | 'expense'. Dates are November 2026.
  transactions: [
    { id: 't01', date: '2026-11-01', kind: 'income', category: 'income', note: 'Salary — Ana', amount: 4200.0 },
    { id: 't02', date: '2026-11-01', kind: 'income', category: 'income', note: 'Salary — Ben', amount: 5600.0 },
    { id: 't03', date: '2026-11-01', kind: 'expense', category: 'housing', note: 'Rent — Maple Court Apt 4B', amount: 1650.0 },
    { id: 't04', date: '2026-11-01', kind: 'expense', category: 'groceries', note: 'Weekly shop — GreenMart', amount: 148.2 },
    { id: 't05', date: '2026-11-01', kind: 'expense', category: 'subscriptions', note: 'Streaming — films', amount: 15.99 },
    { id: 't06', date: '2026-11-01', kind: 'expense', category: 'subscriptions', note: 'Music streaming', amount: 11.99 },
    { id: 't07', date: '2026-11-01', kind: 'expense', category: 'subscriptions', note: 'Cloud storage 200 GB', amount: 2.99 },
    { id: 't08', date: '2026-11-02', kind: 'expense', category: 'dining', note: 'Pizza night with Milo', amount: 38.5 },
    { id: 't09', date: '2026-11-03', kind: 'expense', category: 'transport', note: 'Metro card top-up', amount: 60.0 },
    { id: 't10', date: '2026-11-03', kind: 'expense', category: 'education', note: "Milo's piano lessons", amount: 80.0 },
    { id: 't11', date: '2026-11-04', kind: 'expense', category: 'utilities', note: 'Electricity — City Power', amount: 86.4 },
    { id: 't12', date: '2026-11-05', kind: 'expense', category: 'groceries', note: 'Farmers market', amount: 42.5 },
    { id: 't13', date: '2026-11-05', kind: 'expense', category: 'health', note: "Pharmacy — Milo's vitamins", amount: 18.9 },
    { id: 't14', date: '2026-11-06', kind: 'expense', category: 'utilities', note: 'Internet — Fiber 500', amount: 55.0 },
    { id: 't15', date: '2026-11-06', kind: 'expense', category: 'personal', note: 'Haircut — Ana', amount: 38.0 },
    { id: 't16', date: '2026-11-07', kind: 'expense', category: 'entertainment', note: 'Cinema — family movie', amount: 42.0 },
    { id: 't17', date: '2026-11-08', kind: 'expense', category: 'groceries', note: 'Weekly shop — GreenMart', amount: 132.75 },
    { id: 't18', date: '2026-11-08', kind: 'expense', category: 'shopping', note: 'Winter coats — Milo', amount: 89.0 },
    { id: 't19', date: '2026-11-09', kind: 'expense', category: 'housing', note: "Renter's insurance", amount: 28.0 },
    { id: 't20', date: '2026-11-10', kind: 'expense', category: 'transport', note: 'Fuel — Shell', amount: 48.3 },
    { id: 't21', date: '2026-11-10', kind: 'expense', category: 'pets', note: 'Cat food & litter — Biscuit', amount: 34.6 },
    { id: 't22', date: '2026-11-11', kind: 'expense', category: 'utilities', note: 'Water bill', amount: 41.25 },
    { id: 't23', date: '2026-11-13', kind: 'expense', category: 'health', note: 'Dentist check-up — Ben', amount: 75.0 },
    { id: 't24', date: '2026-11-14', kind: 'income', category: 'income', note: 'Freelance — Ben, weekend project', amount: 650.0 },
    { id: 't25', date: '2026-11-14', kind: 'expense', category: 'dining', note: 'Sushi takeaway', amount: 52.75 },
    { id: 't26', date: '2026-11-15', kind: 'expense', category: 'groceries', note: 'Weekly shop — GreenMart', amount: 156.9 },
    { id: 't27', date: '2026-11-15', kind: 'expense', category: 'entertainment', note: "Board game — Milo's birthday gift", amount: 29.99 },
    { id: 't28', date: '2026-11-17', kind: 'expense', category: 'transport', note: 'Fuel — Shell', amount: 51.2 },
    { id: 't29', date: '2026-11-18', kind: 'expense', category: 'utilities', note: 'Mobile — Ana & Ben', amount: 64.0 },
    { id: 't30', date: '2026-11-19', kind: 'expense', category: 'personal', note: 'Haircut — Ben', amount: 25.0 },
    { id: 't31', date: '2026-11-20', kind: 'expense', category: 'education', note: 'Online course — Ben', amount: 45.0 },
    { id: 't32', date: '2026-11-21', kind: 'expense', category: 'dining', note: 'Family brunch café', amount: 46.2 },
    { id: 't33', date: '2026-11-22', kind: 'expense', category: 'groceries', note: 'Weekly shop — GreenMart', amount: 141.3 },
    { id: 't34', date: '2026-11-24', kind: 'expense', category: 'transport', note: 'Metro card top-up', amount: 60.0 },
    { id: 't35', date: '2026-11-24', kind: 'expense', category: 'pets', note: 'Vet check-up — Biscuit', amount: 48.0 },
    { id: 't36', date: '2026-11-25', kind: 'expense', category: 'shopping', note: 'Black Friday — kitchen mixer', amount: 129.0 },
    { id: 't37', date: '2026-11-26', kind: 'expense', category: 'groceries', note: 'Thanksgiving ingredients', amount: 58.6 },
    { id: 't38', date: '2026-11-27', kind: 'expense', category: 'dining', note: 'Thanksgiving dinner out', amount: 64.0 },
    { id: 't39', date: '2026-11-28', kind: 'expense', category: 'entertainment', note: 'Concert tickets — Ana', amount: 58.0 },
  ],

  // Recurring bills for November. paid = settled this month.
  bills: [
    { id: 'b01', name: 'Rent — Maple Court Apt 4B', amount: 1650.0, dueDay: 1, paid: true },
    { id: 'b02', name: 'Electricity — City Power', amount: 86.4, dueDay: 4, paid: true },
    { id: 'b03', name: 'Internet — Fiber 500', amount: 55.0, dueDay: 6, paid: true },
    { id: 'b04', name: 'Streaming — films', amount: 15.99, dueDay: 1, paid: true },
    { id: 'b05', name: 'Music streaming', amount: 11.99, dueDay: 1, paid: true },
    { id: 'b06', name: 'Cloud storage 200 GB', amount: 2.99, dueDay: 1, paid: true },
    { id: 'b07', name: 'Water bill', amount: 41.25, dueDay: 11, paid: true },
    { id: 'b08', name: 'Gym membership', amount: 35.0, dueDay: 15, paid: false },
    { id: 'b09', name: 'Mobile — Ana & Ben', amount: 64.0, dueDay: 18, paid: true },
    { id: 'b10', name: "Milo's piano lessons", amount: 80.0, dueDay: 3, paid: true },
    { id: 'b11', name: 'Car insurance', amount: 92.0, dueDay: 28, paid: false },
  ],

  // Demo plan target dates, measured from November 28, 2026.
  goals: [
    { id: 'g01', name: 'Emergency fund', saved: 3200, target: 6000, targetDate: '2027-03-31', note: 'Three months of essentials, kept in a separate account.' },
    { id: 'g02', name: 'Family holiday — Japan', saved: 1450, target: 3000, targetDate: '2027-04-30', note: 'Spring trip: flights, rail passes and a week in Kyoto.' },
    { id: 'g03', name: 'New car fund', saved: 5200, target: 12000, targetDate: '2028-06-30', note: 'Replace the 2014 hatchback before next winter.' },
    { id: 'g04', name: "Milo's education", saved: 800, target: 2500, targetDate: '2027-08-31', note: 'Piano, books and the summer coding camp.' },
  ],

  // Twelve-month history. November matches the transactions above exactly:
  // income $10,450.00, spent $3,769.31. November is the lightest month.
  history: [
    { month: 'Dec 2025', income: 10150, spent: 4310.0 },
    { month: 'Jan 2026', income: 10150, spent: 3980.0 },
    { month: 'Feb 2026', income: 10150, spent: 3790.0 },
    { month: 'Mar 2026', income: 10300, spent: 4120.0 },
    { month: 'Apr 2026', income: 10300, spent: 3890.0 },
    { month: 'May 2026', income: 10200, spent: 4050.0 },
    { month: 'Jun 2026', income: 10150, spent: 4020.0 },
    { month: 'Jul 2026', income: 10300, spent: 3885.0 },
    { month: 'Aug 2026', income: 10200, spent: 4190.0 },
    { month: 'Sep 2026', income: 10450, spent: 3955.0 },
    { month: 'Oct 2026', income: 10450, spent: 3810.0 },
    { month: 'Nov 2026', income: 10450, spent: 3769.31 },
  ],
};
