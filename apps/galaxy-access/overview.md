---
title: Galaxy Access
type: app
---

# Galaxy Access

The front desk and back office of nail and beauty salons, by XSofts.
Staff use it for the appointment book, the waiting list, the turns of technicians, tickets, payments, gift cards, payroll and reports.

## Platforms

It is one product with the same features everywhere.
Screens differ a little, for example to fit a phone.

| Platform | What we get | Status |
| --- | --- | --- |
| Web | An address, for Chrome, Edge, Safari and Firefox | We have the address on staging, see [test environment](#test-environment) |
| Android 8 or newer, tablet and phone | An `.apk` file | We have staging builds, get one with `mise run app:download` |
| Windows | An `.exe` file | Later. The developers are building it again with other technology |
| iOS and iPadOS | Nothing yet | Later, the developers promised it |

[App files](../../docs/app-files.md) explains how to add an `.apk` or `.exe`.

## Test environment

We test only **staging**, never production.
The addresses and logins are [encrypted](../../docs/decisions/encrypted-secrets.md) in `fnox.toml`, because anyone can read this repo.

| Test store | Place | Time zone | Who can sign in |
| --- | --- | --- | --- |
| PINK TESTING NATIVE | Mesa, Arizona | Mountain Standard Time, `America/Phoenix` | The merchant |

- **The time zone must match.** The server refuses the sign-in from another one: "Invalid time zone. Please adjust current POS timezone from Asia/Saigon to America/Phoenix". Seen on the web on 2026-12-26.
- **There is one store, made by hand.** Tests that change its data can disturb each other when they run at the same time. Later each worker should get a store of its own.

> [!WARNING]
> Tests create tickets, payments and appointments, and the app can send SMS and email.
> Run them only against the test stores listed here, and never against the store of a real salon.

## Galaxy Portal

The internal website of XSofts, where QA and tech support set up stores for customers.
We use the one of staging, with an admin login, so it can change every store there. Tests change only our own test stores.
We do not test it, but tests may need it before and after:

- **Before:** stores, merchants, settings, employees and services. The Android and Windows apps also need an **activation code** to start. It is in the portal under Settings, Device Profiles, POS.
- **After:** clean up what the test created.

An activation code belongs to one POS profile and one device, and is a secret, like a PIN.
To get one, open the profile in the portal and look at **Device ID**:

- **It is empty:** copy the activation code, and do not save. **Clear** is switched off then.
- **It has a value:** choose **Clear**, copy the new code, and choose **Save**. The device that used the profile before is then signed out.

Our Android tests do this by themselves at the start of every run, so each kind of computer has a profile of its own:

| Profile | Used by |
| --- | --- |
| POS-1 | Devin. Two sessions that test at the same time disturb each other |
| POS-2 | GitHub. Runs there wait for each other, so any number of pull requests is fine |
| POS-3 | Everyone's own computer. Two people who test at the same time disturb each other |

`POS_PROFILE=POS-1 mise run test:android` uses another one.
The login of the merchant opens the portal too, but may not see the POS profiles.
An account for one store with another role may be able to, and nobody has tried that yet.

## How the app behaves

We saw this while testing. It helps to write a test, but it is not a [rule](../../docs/writing-pages.md#business-rules) that a test may check.

| Where | What it does |
| --- | --- |
| Web | A message, such as an error, disappears by itself after about 6 seconds |
| Web | The home page shows its menu about 2 seconds before its data. It is ready when the technicians are there, and `waitForHome()` waits for them |
| Android | It opens on its side, like a tablet, and first asks for the activation code. That field takes only digits. After the activation it needs no sign-in |
| Android | When a code is wrong or old, its message shows that code. So take no picture before the app is activated |
| Android | On the home page, the technicians come last too. The code that opens the app waits for them |
| Android | Buttons can be found by their text. Text fields have no name for tests yet, and the owner asks the developers for one |

## Words

| Word | Meaning |
| --- | --- |
| Technician | The person who does the nails or the beauty service |
| Turn | The place of a technician in the queue, so that customers are shared fairly |
| Ticket | The bill of a customer: services, products, tips and payments. Work on our own board is also called a ticket, so say "salon ticket" when it could be either |
| Waiting list | Customers who walked in without an appointment |
| Station | One device at the front desk. Several stations show the same data |
| Close Out | The report that ends the day |

## Features

These are the names to use for `feature` in a test, and for the pages in `features/`:

`appointments`, `check-in`, `queue`, `tickets`, `payments`, `gift-cards`, `loyalty`, `membership`, `referral`, `timesheet`, `payroll`, `reports`, `back-office`, `multi-station`.

| Page | What it holds |
| --- | --- |
| [Appointments](features/appointments.md) | The book, its first rule, and probable bugs |

The other features have no page yet. Write one with the first test of a feature.
