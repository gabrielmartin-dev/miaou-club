import { test, expect } from "./fixtures.js";
test("admitted signup without verification, profile persistence, logout and protected return", async ({
  page,
  context,
}, testInfo) => {
  const email = `new-${testInfo.project.name}@example.test`;
  const handle = `member_${testInfo.project.name.replaceAll("-", "_")}`;
  await page.goto("/compte");
  await page.getByLabel("Ton pseudo").fill(handle);
  await page.getByLabel("Ton e-mail", { exact: true }).fill(email);
  await page
    .getByLabel("Ton mot de passe", { exact: true })
    .fill("synthetic-ui-password-long");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page
    .getByRole("button", { name: "Créer mon compte", exact: true })
    .click();
  await expect(page).toHaveURL(/\/compte$/);
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Créer mon compte", exact: true })
    .click();
  await expect(page).toHaveURL(/\/profil$/);
  await expect(
    page.getByRole("heading", { name: "Mon profil", exact: true }),
  ).toBeVisible();
  expect((await context.request.get("/api/v1/access")).status()).toBe(200);
  await expect(page.getByRole("heading", { name: handle })).toBeVisible();
  await expect(page.getByLabel("Pseudo")).toHaveValue(handle);
  await expect(page.getByLabel("Pseudo")).toHaveAttribute("readonly", "");
  await page.getByLabel("Biographie").fill("Synthetic biography");
  await page.getByRole("button", { name: "Enregistrer le profil" }).click();
  await expect(page.getByRole("status")).toContainText("Profil enregistré.");
  await page.reload();
  await expect(page.getByLabel("Biographie")).toHaveValue(
    "Synthetic biography",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Se déconnecter", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Retrouve ton petit monde." }),
  ).toBeVisible();
  expect((await context.request.get("/api/v1/me")).status()).toBe(401);
  await page.goto("/figue");
  await expect(page).toHaveURL(/\/profil\?retour=/);
  await page.getByLabel("Ton e-mail", { exact: true }).fill(email);
  await page
    .getByLabel("Ton mot de passe", { exact: true })
    .fill("synthetic-ui-password-long");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(page).toHaveURL(/\/figue$/);
});
test("signup pseudo rule is shown live while typing", async ({ page }) => {
  await page.goto("/compte");
  const input = page.getByLabel("Ton pseudo");
  const rule = page.locator("#handle-rule");
  await input.fill("ab");
  await expect(rule).toContainText("Au moins 3 caractères");
  await input.fill("Synthetic member");
  await expect(rule).toContainText("sans espace");
  await input.fill("Synthetic_Pseudo1");
  await expect(rule).toContainText("Pseudo valide");
});
test("non admitted signup and external return refuse without exposing group content", async ({
  page,
  context,
}) => {
  await page.goto("/compte");
  await page.getByLabel("Ton pseudo").fill("synthetic_outsider");
  await page
    .getByLabel("Ton e-mail", { exact: true })
    .fill("outsider@example.test");
  await page
    .getByLabel("Ton mot de passe", { exact: true })
    .fill("synthetic-ui-password-long");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Créer mon compte", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Inscription impossible",
  );
  expect((await context.request.get("/api/v1/access")).status()).toBe(401);
  await page.goto("/profil?retour=https%3A%2F%2Foutside.example.test");
  await expect(
    page.getByRole("heading", { name: "Retrouve ton petit monde." }),
  ).toBeVisible();
});

test("signup reports an already used e-mail and password fields can be shown", async ({
  page,
}) => {
  await page.goto("/compte");
  await page.getByLabel("Ton pseudo").fill("member_duplicate");
  await page
    .getByLabel("Ton e-mail", { exact: true })
    .fill("admin@example.test");
  const password = page.getByLabel("Ton mot de passe", { exact: true });
  await password.fill("synthetic-ui-password-long");
  const toggle = page.getByRole("button", { name: "Afficher le mot de passe" });
  await expect(password).toHaveAttribute("type", "password");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(
    page.getByRole("button", { name: "Cacher le mot de passe" }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Créer mon compte", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Cet e-mail est déjà utilisé",
  );
});
