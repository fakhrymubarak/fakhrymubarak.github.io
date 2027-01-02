import { test, expect, type Page } from '@playwright/test';

const SECTIONS = ['Projects', 'Experience', 'Articles', 'Contact'];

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

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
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
      // The sections above use fixed-size `content-visibility` placeholders
      // that grow while scrolling, so the first click stops short of these.
      test.fixme(
        name === 'Articles' ||
          name === 'Contact' ||
          (name === 'Experience' && isMobile),
        'Navigation stops short of the section'
      );

      const section = page.locator(`#${name.toLowerCase()}`);
      await expect(section).not.toBeInViewport();

      const nav = await openNav(page, isMobile);
      await nav.getByRole('button', { name }).click();

      await expect(section).toBeInViewport();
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
