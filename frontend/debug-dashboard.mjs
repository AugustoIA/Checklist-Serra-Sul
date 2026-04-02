import { fetchDashboardStats } from './src/app/actions/dashboard.actions';

async function test() {
  const result = await fetchDashboardStats();
  console.log('Dashboard Stats:', JSON.stringify(result, null, 2));
}

test();
