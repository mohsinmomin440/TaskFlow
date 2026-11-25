import { expect, test } from '@playwright/test';

test.describe('TaskFlow End-to-End Full-Stack Journey', () => {
  test('registers, creates workspace/project/task, moves on Kanban, persists on refresh, comments, checks notifications & analytics, and logs out', async ({
    page,
  }) => {
    const unique = `${Date.now()}`;
    const email = `e2e.${unique}@taskflow.test`;
    const password = 'E2ePassword123';

    // 1. Unauthorized visit redirects to login
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    // 2. Register new account
    await page.getByRole('link', { name: /create one/i }).click();
    await expect(page).toHaveURL(/\/register/);

    await page.getByLabel(/full name/i).fill('Jordan Taylor');
    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/initial workspace name/i).fill('Jordan HQ');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Welcome back, Jordan/i)).toBeVisible();

    // 3. Create an additional workspace via Workspace Switcher
    await page.getByRole('button', { name: /switch workspace/i }).click();
    await page.getByRole('menuitem', { name: /new workspace/i }).click();
    await page.getByLabel(/workspace name/i).fill('E2E Production Workspace');
    await page.getByRole('button', { name: /create workspace/i }).click();
    await expect(page.getByRole('button', { name: /switch workspace/i })).toContainText(
      'E2E Production Workspace'
    );

    // 4. Create a Project
    await page.getByRole('link', { name: /^projects$/i }).click();
    await expect(page).toHaveURL(/\/projects/);
    await page.getByRole('button', { name: /new project/i }).click();
    const projectDialog = page.getByRole('dialog', { name: /create project/i });
    await projectDialog.getByLabel(/project name/i).fill('Apollo Launch');
    await projectDialog.getByRole('button', { name: /create project/i }).click();
    await expect(page.getByText('Apollo Launch')).toBeVisible();

    // 5. Create & Assign a Task
    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);
    await page.getByRole('button', { name: /new task/i }).click();
    const taskDialog = page.getByRole('dialog', { name: /create new task/i });
    await taskDialog.getByLabel(/^title$/i).fill('Ship Kanban Drag Sync');
    await expect(taskDialog.getByLabel(/^project$/i).locator('option')).toHaveCount(2);
    await expect(taskDialog.getByLabel(/^assignee$/i).locator('option')).toHaveCount(2);
    await taskDialog.getByLabel(/^project$/i).selectOption({ index: 1 });
    await taskDialog.getByLabel(/^assignee$/i).selectOption({ index: 1 });
    await taskDialog.getByRole('button', { name: /create task/i }).click();
    await expect(page.getByText('Ship Kanban Drag Sync')).toBeVisible();

    // 6. Move Task across Kanban Columns via drag-and-drop
    await page.getByRole('link', { name: /kanban board/i }).click();
    await expect(page).toHaveURL(/\/kanban/);

    const todoColumn = page.getByTestId('kanban-column-TODO');
    const inProgressColumn = page.getByTestId('kanban-column-IN_PROGRESS');
    const card = todoColumn.getByText('Ship Kanban Drag Sync');
    await expect(card).toBeVisible();

    const cardBox = await card.boundingBox();
    const targetBox = await inProgressColumn.boundingBox();
    expect(cardBox).not.toBeNull();
    expect(targetBox).not.toBeNull();

    const startX = cardBox.x + cardBox.width / 2;
    const startY = cardBox.y + cardBox.height / 2;
    const statusPatchPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/v1/tasks/') &&
        res.url().includes('/status') &&
        res.status() === 200
    );
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    // Move slightly first to exceed dnd-kit activation distance (6px)
    await page.mouse.move(startX + 15, startY + 10, { steps: 5 });
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + 140, { steps: 15 });
    await page.mouse.up();
    await statusPatchPromise;

    await expect(inProgressColumn.getByText('Ship Kanban Drag Sync')).toBeVisible();

    // 7. Refresh browser and verify MongoDB + HttpOnly session persistence
    await page.reload();
    await expect(page).toHaveURL(/\/kanban/);
    await expect(
      page.getByTestId('kanban-column-IN_PROGRESS').getByText('Ship Kanban Drag Sync')
    ).toBeVisible();

    // 8. Open task drawer and add a comment
    await page.getByTestId('kanban-column-IN_PROGRESS').getByText('Ship Kanban Drag Sync').click();
    await page.getByPlaceholder('Write a comment...').fill('Verified persistence across reload!');
    await page.getByRole('button', { name: /^post$/i }).click();
    await expect(page.getByText('Verified persistence across reload!')).toBeVisible();
    await page.getByRole('button', { name: /close drawer/i }).click();

    // 9. Open Notifications page
    await page.getByRole('link', { name: /^notifications$/i }).click();
    await expect(page).toHaveURL(/\/notifications/);
    await expect(page.getByRole('heading', { name: /^notifications$/i })).toBeVisible();

    // 10. Open Analytics page and verify real stats
    await page.getByRole('link', { name: /^analytics$/i }).click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByRole('heading', { name: /analytics & reports/i })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Apollo Launch' })).toBeVisible();

    // 11. Logout & Login check
    await page.getByRole('button', { name: /open profile menu/i }).click();
    await page.getByRole('menuitem', { name: /log out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/analytics');
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel(/email address/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
