# Balaji Milk Delivery

Flow: scooter splash, login, home with brand categories and customer cards, then register, bills and payments.

Phone-first milk delivery register and billing app (React + TypeScript + Firebase). Installable as a PWA.

## Run
    npm install
    npm run demo    # sample data, no login, nothing sent to Firebase
    npm run dev     # your real Firebase project (copy .env.example to .env.local)
    npm run build

## Publish (Vercel)
1. Push this folder to a GitHub repository and import it in Vercel (preset: Vite, output: dist).
2. Add the VITE_FIREBASE_* variables from .env.example.
3. Add the Vercel domain under Firebase Authentication > Settings > Authorized domains.
Optional: enable Google under Authentication > Sign-in method to use the Google button.
4. Put your admin email in firestore.rules and publish the rules in the Firebase console.
5. Open the link on a phone and choose "Add to Home screen".

## Today milk sales
- Litres and money per brand for customers marked present (daily + extra - returned).
- Commission is Rs 5 per litre (COMMISSION_PER_LITRE in src/lib/billing.ts), taken off the total.

## Billing rules
- Bill = daily quantity x days in the month x price + extra - absent - returned + delivery.
- Tea points (paid daily), watchmen, KBR 1 and KBR 2 (or any customer with "No bill" ticked) get no bill, but their milk counts in today's sales.
- Uses the same month's register. In the daily summary 2 packets make 1 L, except Mother Dairy where 5 packets make 1 L.
- Delivery charge: per subscribed unit per month, or per delivered unit per day (Settings).

## Known limits
- Outstanding is an estimate: this month's bills minus this month's payments.
- Needs an internet connection.

## Data
Collections: customers, monthlyRegisters, monthlyBills, payments (same as version 1).
