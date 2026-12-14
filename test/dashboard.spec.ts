import { assertNoErrors } from './utils/assertNoErrors.ts';
import { expect, test } from '@playwright/test';

test.beforeEach(({ page }) => assertNoErrors(page));

test('Show correct dashboard values based on incomes and expenses', async ({ page }) => {
  await page.goto('/income');
  await page.getByTestId('group-0-budget-0-0').fill('1000');
  await page.getByTestId('group-1-budget-0-0').fill('200');

  await page.getByTestId('navigation-expenses').click();
  await expect(page.getByTestId('group-0-budget-0-0')).toBeEmpty();

  await page.getByTestId('group-0-budget-0-0').fill('300');
  await page.getByTestId('group-1-budget-0-0').fill('100');

  await page.getByTestId('navigation-dashboard').click();
  await expect(page.getByTestId('income-value')).toContainText('€1,200');
  await expect(page.getByTestId('expenses-value')).toContainText('€400');
  await expect(page.getByTestId('expenses-sub')).toContainText('33%');
  await expect(page.getByTestId('ending-balance-value')).toContainText('€800');
});

test('Show correct all time values based on the demo data', async ({ page }) => {
  await page.goto('/#demo');
  await page.getByTestId('view-all-time').click();

  await expect(page.getByTestId('all-time-savings')).toHaveText('€85,648');
  await expect(page.getByTestId('all-time-expenses')).toHaveText('€120,752');
  await expect(page.getByTestId('all-time-income')).toHaveText('€206,400');
  await expect(page.getByTestId('yoy-expense-growth')).toHaveText('-19.19%');
  await expect(page.getByTestId('yoy-income-growth')).toHaveText('11.04%');
});

test('Show correct remaining balance', async ({ page }) => {
  const year = new Date().getFullYear();

  await page.clock.setFixedTime(`${year}-12-15`);
  await page.goto('/#demo');
  await expect(page.getByTestId('remaining-balance-alt')).toHaveText(/to an end/);
  await expect(page.getByTestId('remaining-balance-value')).toBeHidden();

  await page.clock.setFixedTime(`${year}-11-15`);
  await expect(page.getByTestId('remaining-balance-alt')).toBeHidden();
  await expect(page.getByTestId('remaining-balance-value')).toHaveText('€2,581');

  await page.getByTestId('navigation-settings').click();
  await page.getByTestId('change-month-offset').click();
  await page.getByTestId('change-month-offset-2').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('remaining-balance-alt')).toBeHidden();
  await expect(page.getByTestId('remaining-balance-value')).toHaveText('€9,253');

  await page.getByTestId('navigation-settings').click();
  await page.getByTestId('change-month-offset').click();
  await page.getByTestId('change-month-offset-11').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('remaining-balance-alt')).toHaveText(/the past/);
  await expect(page.getByTestId('remaining-balance-value')).toBeHidden();

  await page.clock.setFixedTime(`${year + 1}-12-15`);
  await expect(page.getByTestId('remaining-balance-alt')).toBeHidden();
  await expect(page.getByTestId('remaining-balance-value')).toHaveText('€41,817');
  await expect(page.getByTestId('remaining-balance-sub')).toContainText('100%');
});

test('Show reduced dashboard for mobile devices', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('navigation-toggle-theme')).toBeVisible();
  await expect(page.getByTestId('navigation-dashboard')).toBeVisible();
  await expect(page.getByTestId('navigation-income')).toBeVisible();
  await expect(page.getByTestId('navigation-expenses')).toBeVisible();
  await expect(page.getByTestId('navigation-tools-menu')).toBeVisible();
  await expect(page.getByTestId('navigation-change-year')).toBeVisible();
  await expect(page.getByTestId('navigation-settings')).toBeVisible();
  await expect(page.getByTestId('navigation-info')).toBeVisible();
  await expect(page.getByTestId('navigation-cloud')).toBeVisible();

  await page.setViewportSize({ width: 430, height: 932 });
  await expect(page.getByTestId('navigation-toggle-theme')).toBeHidden();
  await expect(page.getByTestId('navigation-dashboard')).toBeVisible();
  await expect(page.getByTestId('navigation-income')).toBeVisible();
  await expect(page.getByTestId('navigation-expenses')).toBeVisible();
  await expect(page.getByTestId('navigation-tools-menu')).toBeVisible();
  await expect(page.getByTestId('navigation-change-year')).toBeHidden();
  await expect(page.getByTestId('navigation-settings')).toBeHidden();
  await expect(page.getByTestId('navigation-info')).toBeHidden();
  await expect(page.getByTestId('navigation-cloud')).toBeVisible();
});

test('Explore expense groups in the compact Sankey view', async ({ page }) => {
  await page.goto('/#demo');

  const chart = page.getByTestId('distribution-sankey');
  const details = page.getByTestId('show-expense-details');
  const home = chart.getByText(/^Home \(/);
  const insurance = chart.getByText(/^Insurance \(/);
  const rent = chart.getByText(/^Rent\/mortgage \(/);

  await expect(rent).toBeVisible();
  await expect(home).toHaveText('Home (€30,800)');
  await details.click();
  await expect(details).toHaveAttribute('aria-pressed', 'false');
  await expect(rent).toBeHidden();
  await expect(home).toHaveText('Home (€30,800)');
  await expect(insurance).toBeVisible();

  await home.click();
  await expect(rent).toHaveText('Rent/mortgage (€28,800)');
  await expect(chart.getByText('Property taxes (€2,000)', { exact: true })).toBeVisible();
  await expect(insurance).toBeHidden();
  await expect(chart.locator('text')).toHaveCount(3);

  await page.getByTestId('sankey-back').click();
  await expect(rent).toBeHidden();
  await expect(insurance).toBeVisible();

  // Resizing recreates the chart, including its click handlers.
  await page.setViewportSize({ width: 1440, height: 1000 });
  await insurance.click();
  await expect(chart.getByText('Health (€4,500)', { exact: true })).toBeVisible();
  await expect(home).toBeHidden();

  await page.getByTestId('navigation-change-year').click();
  await page.getByTestId(`navigation-change-year-${new Date().getFullYear() - 1}`).click();
  await expect(page.getByTestId('sankey-back')).toBeHidden();
  await expect(home).toHaveText('Home (€20,200)');
  await expect(rent).toBeHidden();
  await home.click();
  await expect(rent).toHaveText('Rent/mortgage (€19,200)');

  await page.getByTestId('switch-chart-type-tree').click();
  await expect(details).toBeHidden();
  await expect(page.getByTestId('sankey-back')).toBeHidden();
  await page.getByTestId('switch-chart-type-sankey').click();
  await expect(home).toBeVisible();
  await expect(rent).toBeHidden();

  await page.reload();
  await expect(details).toHaveAttribute('aria-pressed', 'false');
  await expect(home).toBeVisible();
  await expect(rent).toBeHidden();

  await details.click();
  await expect(rent).toBeVisible();
  await expect(insurance).toBeVisible();
});

test('Keep Sankey values and percentages correct when focusing an expense group', async ({ page }) => {
  await page.goto('/#demo');

  const chart = page.getByTestId('distribution-sankey');
  const home = chart.getByText(/^Home \(/);
  const rent = chart.getByText(/^Rent\/mortgage \(/);

  await page.getByTestId('show-expense-details').click();
  await home.click();
  await page.getByTestId('show-percentages').click();
  await expect(home).toHaveText('Home (100%)');
  await expect(rent).toHaveText('Rent/mortgage (93.51%)');
  await expect(chart.getByText('Property taxes (6.49%)', { exact: true })).toBeVisible();

  await page.getByTestId('show-percentages').click();
  await page.getByTestId('show-averages').click();
  await expect(home).toHaveText('Home (€2,566.67)');
  await expect(rent).toHaveText('Rent/mortgage (€2,400)');

  await page.getByTestId('sankey-back').click();
  await expect(home).toHaveText('Home (€2,566.67)');
  await expect(rent).toBeHidden();
  await home.click();
  await page.getByTestId('show-expense-details').click();
  await expect(page.getByTestId('sankey-back')).toBeHidden();
  await expect(chart.getByText(/^Insurance \(/)).toBeVisible();
  await expect(rent).toHaveText('Rent/mortgage (€2,400)');
});
