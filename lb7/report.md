# Лабораторна робота №7

## Статичний аналіз коду та автоматизація перевірок якості за допомогою GitHub Actions

**Виконав:** Зиков Олександр

**Дата:** 08.12.2026

---

## Середовище тестування

- Node.js: v24.12.0 (локально), Node.js 22 (GitHub Actions runner)
- npm: 11.20.0
- ESLint: v10.16.0 (@eslint/js, globals)
- Vitest: v5.0.3
- Репозиторій: <https://github.com/Aleksandr-Zykov/software-quality>
- Гілка: lb7

## Test Basis

Об'єкт тестування - навчальний проєкт із ЛР №6 (скопійовано у lb7/), для статичного аналізу додано файл src/order-utils.js. Очікувана поведінка функцій:

| Функція | Очікувана поведінка | Приклад |
|---|---|---|
| calculateOrderTotal(price, quantity) | Повертає добуток ціни та кількості. Знижка не передбачена. | 100, 3 -> 300 |
| calculateOrderWithDelivery(total, shippingCost) | Повертає суму вартості замовлення та доставки. | 300, 100 -> 400 |

## Статичний аналіз

ESLint налаштовано через eslint.config.js: files src/**/*.js, recommended набір @eslint/js, глобальні ідентифікатори Node.js, правила no-unused-vars: error та no-undef: error.

Файл: src/order-utils.js

| Правило | Проблема | Виправлення |
|---|---|---|
| no-unused-vars | 'temporaryDiscount' is assigned a value but never used (2:11) | Зайву змінну видалено: згідно Test Basis функція лише перемножує ціну та кількість, знижка не передбачена |
| no-unused-vars | 'shippingCost' is defined but never used (6:51) | Параметр shippingCost використано у виразі, який повертає функція |
| no-undef | 'deliveryCost' is not defined (7:20) | Невизначену змінну deliveryCost замінено на параметр shippingCost |

![ESLint виявив 3 порушення у order-utils.js](screenshots/01_eslint_3_errors.png)

| Етап | Errors | Warnings |
|---|---|---|
| До виправлення | 3 | 0 |
| Після виправлення | 0 | 0 |

![Після виправлення ESLint не має зауважень](screenshots/02_eslint_clean.png)

## Результати тестування

Два unit-тести у tests/order-utils.test.js (AAA, toBe()) перевіряють виправлені функції:

| Функція | Test Data | Expected | Actual | Result |
|---|---|---|---|---|
| calculateOrderTotal | 100, 3 | 300 | 300 | Passed |
| calculateOrderWithDelivery | 300, 100 | 400 | 400 | Passed |

![Vitest: 2 passed для order-utils](screenshots/03_vitest_order_utils_2_passed.png)

Команди перевірок: npm run lint (eslint src --max-warnings 0 - навіть одне попередження завершує перевірку невдало) та npm run test:ci (локальні тести Vitest; перевірки Postman Echo та SauceDemo не запускаються, оскільки залежать від зовнішніх систем).

![npm run lint чисто та npm run test:ci - 19 passed](screenshots/04_lint_test_ci_19_passed.png)

## Continuous Integration

Workflow: Code Quality (.github/workflows/quality.yml у корені репозиторію). Запуск після push у гілки [lb7, main] та за подіями Pull Request у main; job quality на ubuntu-latest, Node.js 22, кеш npm за lb7/package-lock.json; default working-directory - lb7; кроки: checkout -> setup-node -> npm ci -> npm run lint -> npm run test:ci.

| Етап | Expected | Actual | Workflow Run (URL) |
|---|---|---|---|
| Початковий запуск | Success | Success | [Configure ESLint and GitHub Actions #1](https://github.com/Aleksandr-Zykov/software-quality/actions/runs/47954992000) |
| Контрольоване порушення | Failure | Failure | [Introduce lint violation for CI demonstration #2](https://github.com/Aleksandr-Zykov/software-quality/actions/runs/47955191069) |
| Після виправлення | Success | Success | [Fix lint violation #3](https://github.com/Aleksandr-Zykov/software-quality/actions/runs/47955300495) |

Початковий запуск: усі кроки зелені, на кроці Run Unit and Component Integration Tests - 3 passed тест-файли, 19 passed тестів.

![Початковий запуск Workflow - Success, 19 passed](screenshots/06_ci_run1_success.png)

### Експеримент Success -> Failure -> Success

У calculateOrderTotal навмисно додано порушення: const unusedValue = 100;. Локально механізми розійшлися: npm run test:ci - 19 passed (функція повертає правильний результат), але npm run lint - 1 problem: 'unusedValue' is assigned a value but never used (no-unused-vars). Тобто динамічна перевірка не помітила дефект, який знайшов статичний аналіз.

![Експеримент локально: тести проходять, ESLint повідомляє про no-unused-vars](screenshots/05_experiment_lint_fail.png)

Після коміту "Introduce lint violation for CI demonstration" Workflow завершився Failure: невдалим виявився крок Run ESLint, а крок Run Unit and Component Integration Tests отримав статус Skipped.

![Запуск #2 - Failure на кроці Run ESLint, наступні кроки Skipped](screenshots/07_ci_run2_failure.png)

Після видалення unusedValue та коміту "Fix lint violation" запуск знову Success.

![Запуск #3 - Success після виправлення](screenshots/09_ci_run3_success.png)

![Історія запусків Code Quality](screenshots/08_ci_history.png)

## Аналіз невдалого запуску

- Step, що завершився невдало: Run ESLint (Process completed with exit code 1);
- Правило ESLint: no-unused-vars;
- Причина порушення: змінна unusedValue оголошена та ініціалізована, але ніде не використовується;
- Чому наступний Step не виконався: за замовчуванням після невдалого кроку наступні звичайні кроки пропускаються (Skipped) - Run Unit and Component Integration Tests не виконувався у цьому запуску (Skipped не означає, що тести не пройшли - вони не виконувалися);
- Спосіб виправлення: видалено unusedValue, локально перевірено npm run lint та npm run test:ci, закомічено "Fix lint violation" - наступний запуск Success.

## Pull Request

Посилання: <https://github.com/Aleksandr-Zykov/software-quality/pull/4>

Результат Checks: 2 перевірки - Code Quality (on: push) та Code Quality (on: pull_request), обидві Success.

![Pull Request "Complete Lab 7 - Code Quality and CI" - Checks 2, обидва Success](screenshots/10_pr_checks.png)

## Висновок

У ході лабораторної роботи опановано основні прийоми статичного аналізу коду та автоматизації перевірок якості за допомогою GitHub Actions:

- налаштовано ESLint у проєкті (eslint.config.js з recommended набором @eslint/js, глобальними ідентифікаторами Node.js та правилами no-unused-vars/no-undef у режимі error);
- виконано статичний аналіз src/order-utils.js: знайдено 3 помилки (2 x no-unused-vars, 1 x no-undef) та виправлено з урахуванням очікуваної поведінки функцій за Test Basis - знижки немає, доставка додається параметром shippingCost; після виправлення - 0 errors, 0 warnings;
- створено два unit-тести (AAA, toBe()), які підтвердили поведінку calculateOrderTotal(100, 3) -> 300 та calculateOrderWithDelivery(300, 100) -> 400;
- у package.json підготовлено команди npm run lint (--max-warnings 0) та npm run test:ci (лише локальні тести - без залежних від зовнішніх систем);
- налаштовано GitHub Actions Workflow quality.yml: перевірки виконуються на ubuntu-latest з Node.js 22 у робочій директорії lb7 при кожному push у lb7/main та Pull Request у main;
- виконано експеримент Success -> Failure -> Success: правильний результат функції не гарантує якості коду - статичний аналіз знайшов порушення, якого не помітили тести, а невдалий крок Run ESLint зупинив виконання наступних кроків (Skipped);
- створено Pull Request lb7 -> main: обидва Checks (on: push, on: pull_request) Success.
