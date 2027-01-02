import { test, expect, type Locator, type Page } from '@playwright/test';

const SECTIONS = ['Projects', 'Experience', 'Articles', 'Contact'];

const ARTICLES = Array.from({ length: 5 }, (_, index) => ({
  id: `article-${index}`,
  title: `Test article ${index}`,
  description: 'Test description',
  url: 'https://example.com',
  publishedDate: '2026-01-01T00:00:00Z',
  readTime: '5 min read',
  tags: ['test'],
  contentSnippet: 'Test snippet',
}));

const menuButton = (page: Page) =>
  page.getByRole('button', { name: /toggle mobile menu/i });

const mobileNav = (page: Page) =>
  page.getByRole('navigation', { name: 'Mobile navigation' });

// Small screens only have the nav links inside the mobile menu.
const openNav = async (page: Page, isMobile: boolean) => {
  if (!isMobile) {
    return page.getByRole('navigation', { name: 'Main navigation' });
  }
  await menuButton(page).click();
  return mobileNav(page);
};

const distanceFromTop = (section: Locator) =>
  section.evaluate(element => Math.abs(element.getBoundingClientRect().top));

test.describe('Navigation', () => {
  // After a local build the dev server also serves the service worker, which
  // bypasses `page.route` and reloads the page on a first visit.
  test.use({ serviceWorkers: 'block' });

  let sendArticles: () => void;

  test.beforeEach(async ({ page }) => {
    // Articles wait for `sendArticles`, so a test can load them after a click,
    // when they push the sections below them down.
    const articlesSent = new Promise<void>(resolve => (sendArticles = resolve));
    await page.route('**/api/medium', async route => {
      await articlesSent;
      await route.fulfill({ json: { articles: ARTICLES } });
    });

    // The site defaults to Indonesian; these specs use the English labels.
    await page.addInitScript(() => localStorage.setItem('language', 'en'));
    await page.goto('/');

    // Sections are lazy-loaded, and a nav click does nothing until they exist.
    for (const name of SECTIONS) {
      await expect(page.locator(`#${name.toLowerCase()}`)).toBeAttached();
    }
  });

  test('should show all navigation items', async ({ page, isMobile }) => {
    const nav = await openNav(page, isMobile);

    for (const name of ['Home', ...SECTIONS]) {
      await expect(nav.getByRole('button', { name })).toBeVisible();
    }
  });

  for (const name of SECTIONS) {
    test(`should navigate to ${name.toLowerCase()} section`, async ({
      page,
      isMobile,
    }) => {
      const section = page.locator(`#${name.toLowerCase()}`);
      await expect(section).not.toBeInViewport();

      const nav = await openNav(page, isMobile);
      await nav.getByRole('button', { name }).click();
      sendArticles();

      await expect(page.getByText(ARTICLES[0].title)).toBeAttached();
      await expect.poll(() => distanceFromTop(section)).toBeLessThanOrEqual(1);
    });
  }

  test.describe('mobile menu', () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test('should toggle', async ({ page }) => {
      await menuButton(page).click();
      await expect(mobileNav(page)).toBeVisible();

      await menuButton(page).click();
      await expect(mobileNav(page)).not.toBeVisible();
    });

    test('should close when a navigation item is clicked', async ({ page }) => {
      await menuButton(page).click();
      await mobileNav(page).getByRole('button', { name: 'Projects' }).click();

      await expect(mobileNav(page)).not.toBeVisible();
    });
  });
});
