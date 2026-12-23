/**
 * Test integrimi porosish (Supabase anon key + llogari test).
 * node --env-file=.env.test.local scripts/test-porosi-integration.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

const TEST_MARKER = 'TEST';
const PRISHTINE = { lat: 42.6629, lng: 21.1655 };
const PHONE_OK = '044123456';

const results = [];

function env(name) {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Mungon ${name} në .env.test.local`);
  return v;
}

function record(name, status, detail = '') {
  results.push({ name, status, detail });
  const icon = status === 'kaloi' ? 'OK' : status === 'dështoi' ? 'FAIL' : 'SKIP';
  console.log(`[${icon}] ${name}${detail ? ` — ${detail}` : ''}`);
}

function rpcPayload(items, overrides = {}) {
  return {
    p_items: items,
    p_customer_name: overrides.name ?? `${TEST_MARKER} Klient`,
    p_customer_phone: overrides.phone ?? PHONE_OK,
    p_delivery_address: overrides.address ?? 'Rruga TEST 12, Prishtinë',
    p_delivery_instructions: overrides.instructions ?? TEST_MARKER,
    p_fulfillment_type: overrides.fulfillmentType ?? 'delivery',
    p_idempotency_key: overrides.idempotencyKey ?? randomUUID(),
    p_delivery_lat: overrides.fulfillmentType === 'pickup' ? null : (overrides.lat ?? PRISHTINE.lat),
    p_delivery_lng: overrides.fulfillmentType === 'pickup' ? null : (overrides.lng ?? PRISHTINE.lng),
  };
}

async function signIn(supabase, email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Hyrja ${email}: ${error.message}`);
}

async function fetchOrderProduct(supabase) {
  const { data, error } = await supabase
    .from('products')
    .select('id, price_cents, name')
    .eq('is_available', true)
    .not('price_cents', 'is', null)
    .gte('price_cents', 500)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function fetchCheapProduct(supabase) {
  const { data, error } = await supabase
    .from('products')
    .select('id, price_cents')
    .eq('is_available', true)
    .not('price_cents', 'is', null)
    .lt('price_cents', 500)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function readOrder(supabase, orderId) {
  const [{ data: order }, { data: items }] = await Promise.all([
    supabase.from('orders').select('*').eq('id', orderId).maybeSingle(),
    supabase.from('order_items').select('*').eq('order_id', orderId),
  ]);
  return { order, items: items ?? [] };
}

async function main() {
  const url = env('EXPO_PUBLIC_SUPABASE_URL');
  const key = env('EXPO_PUBLIC_SUPABASE_KEY');
  const customerEmail = env('TEST_CUSTOMER_EMAIL');
  const customerPassword = env('TEST_CUSTOMER_PASSWORD');
  const adminEmail = env('TEST_ADMIN_EMAIL');
  const adminPassword = env('TEST_ADMIN_PASSWORD');
  const driverEmail = env('TEST_DRIVER_EMAIL');
  const driverPassword = env('TEST_DRIVER_PASSWORD');

  const anon = createClient(url, key);
  let product;
  try {
    const guest = createClient(url, key);
    await signIn(guest, customerEmail, customerPassword);
    product = await fetchOrderProduct(guest);
    await guest.auth.signOut();
  } catch (e) {
    console.error(e);
    record('Përgatitje (produkt + llogari)', 'dështoi', String(e.message ?? e));
    printTable();
    process.exit(1);
  }

  if (!product) {
    record('Përgatitje produkt ≥5€', 'dështoi', 'Nuk ka produkt të disponueshëm me price_cents >= 500');
    printTable();
    process.exit(1);
  }

  const lineItem = [{ product_id: product.id, quantity: 1, note: `${TEST_MARKER} shënim` }];

  // Anonim — create_order
  {
    const { error } = await anon.rpc('create_order', rpcPayload(lineItem));
    if (error) record('Refuzim: përdorues i pakyçur', 'kaloi', error.message.slice(0, 80));
    else record('Refuzim: përdorues i pakyçur', 'dështoi', 'RPC u krye pa hyrje');
  }

  const customer = createClient(url, key);
  await signIn(customer, customerEmail, customerPassword);

  // Telefon i pavlefshëm
  {
    const { error } = await customer.rpc(
      'create_order',
      rpcPayload(lineItem, { phone: '12345', idempotencyKey: randomUUID() })
    );
    if (error && /telefon|043|044/i.test(error.message)) {
      record('Refuzim: telefon i pavlefshëm', 'kaloi');
    } else record('Refuzim: telefon i pavlefshëm', 'dështoi', error?.message ?? 'pa gabim');
  }

  // Nën 5 €
  {
    const cheap = await fetchCheapProduct(customer);
    if (!cheap) {
      record('Refuzim: nën 5 €', 'nuk u testua', 'Nuk ka produkt < 500 cent');
    } else {
      const { error } = await customer.rpc(
        'create_order',
        rpcPayload([{ product_id: cheap.id, quantity: 1 }], { idempotencyKey: randomUUID() })
      );
      if (error && /minimale|minimum|5\.00/i.test(error.message)) {
        record('Refuzim: nën 5 €', 'kaloi');
      } else record('Refuzim: nën 5 €', 'dështoi', error?.message ?? 'pa gabim');
    }
  }

  // Restorant i mbyllur
  {
    const admin = createClient(url, key);
    await signIn(admin, adminEmail, adminPassword);
    const { data: before } = await admin.from('restaurant_settings').select('is_open').eq('id', 1).single();
    await admin.rpc('set_restaurant_open', { p_is_open: false });
    const { error } = await customer.rpc(
      'create_order',
      rpcPayload(lineItem, { idempotencyKey: randomUUID() })
    );
  await admin.rpc('set_restaurant_open', { p_is_open: before?.is_open !== false });
  await admin.auth.signOut();
    if (error && /mbyllur/i.test(error.message)) record('Refuzim: restorant i mbyllur', 'kaloi');
    else record('Refuzim: restorant i mbyllur', 'dështoi', error?.message ?? 'pa gabim');
  }

  // Porosi dërgesë
  let deliveryOrderId = null;
  {
    const keyId = randomUUID();
    const { data, error } = await customer.rpc(
      'create_order',
      rpcPayload(lineItem, { idempotencyKey: keyId })
    );
    if (error) {
      record('Porosi dërgesë (adresa, lokacion, shënime, totali)', 'dështoi', error.message);
    } else {
      deliveryOrderId = data;
      const { order, items } = await readOrder(customer, data);
      const ok =
        order &&
        order.fulfillment_type === 'delivery' &&
        order.delivery_lat != null &&
        items.length === 1 &&
        items[0].quantity === 1 &&
        items[0].note?.includes(TEST_MARKER);
      record(
        'Porosi dërgesë (adresa, lokacion, shënime, totali)',
        ok ? 'kaloi' : 'dështoi',
        ok ? `id=${data}` : 'verifikim DB dështoi'
      );
    }
  }

  // Porosi pickup
  {
    const { data, error } = await customer.rpc(
      'create_order',
      rpcPayload(lineItem, {
        fulfillmentType: 'pickup',
        address: null,
        idempotencyKey: randomUUID(),
      })
    );
    if (error) {
      record('Porosi marrje në lokal', 'dështoi', error.message);
    } else {
      const { order } = await readOrder(customer, data);
      const ok = order?.fulfillment_type === 'pickup' && order.delivery_address == null;
      record('Porosi marrje në lokal', ok ? 'kaloi' : 'dështoi');
    }
  }

  // Anulim vetëm pending
  {
    const { data: pendingId, error: cErr } = await customer.rpc(
      'create_order',
      rpcPayload(lineItem, { idempotencyKey: randomUUID(), name: `${TEST_MARKER} Anulim` })
    );
    if (cErr || !pendingId) {
      record('Anulim nga klienti (pending)', 'nuk u testua', cErr?.message);
    } else {
      const { error: cancelOk } = await customer.rpc('cancel_my_order', { p_order_id: pendingId });
      const { order } = await readOrder(customer, pendingId);
      if (!cancelOk && order?.status === 'cancelled') {
        record('Anulim nga klienti (pending)', 'kaloi');
      } else {
        record('Anulim nga klienti (pending)', 'dështoi', cancelOk?.message);
      }
    }

    if (deliveryOrderId) {
      const admin = createClient(url, key);
      await signIn(admin, adminEmail, adminPassword);
      await admin.rpc('admin_set_order_status', {
        p_order_id: deliveryOrderId,
        p_new_status: 'preparing',
      });
      await admin.auth.signOut();
      const { error: cancelBad } = await customer.rpc('cancel_my_order', {
        p_order_id: deliveryOrderId,
      });
      if (cancelBad && /pending|anulohet/i.test(cancelBad.message)) {
        record('Refuzim anulim kur jo pending', 'kaloi');
      } else record('Refuzim anulim kur jo pending', 'dështoi', cancelBad?.message ?? 'anuluar gabim');
    } else {
      record('Refuzim anulim kur jo pending', 'nuk u testua');
    }
  }

  // Admin status + korrier
  if (deliveryOrderId) {
    const admin = createClient(url, key);
    await signIn(admin, adminEmail, adminPassword);
    await admin.rpc('admin_set_order_status', {
      p_order_id: deliveryOrderId,
      p_new_status: 'ready_for_delivery',
    });
    await admin.auth.signOut();

    const driver = createClient(url, key);
    await signIn(driver, driverEmail, driverPassword);
    const { error: claimErr } = await driver.rpc('claim_order', { p_order_id: deliveryOrderId });
    const { error: wayErr } = await driver.rpc('set_delivery_status', {
      p_order_id: deliveryOrderId,
      p_new_status: 'on_the_way',
    });
    const { error: delErr } = await driver.rpc('set_delivery_status', {
      p_order_id: deliveryOrderId,
      p_new_status: 'delivered',
    });
    const { order } = await readOrder(driver, deliveryOrderId);
    if (!claimErr && !wayErr && !delErr && order?.status === 'delivered') {
      record('Admin status + korrier claim + dorëzim', 'kaloi');
    } else {
      record(
        'Admin status + korrier claim + dorëzim',
        'dështoi',
        [claimErr, wayErr, delErr].filter(Boolean).map(e => e.message).join('; ')
      );
    }
    await driver.auth.signOut();
  } else {
    record('Admin status + korrier claim + dorëzim', 'nuk u testua');
  }

  // Izolim porosish
  {
    const other = createClient(url, key);
    const secondEmail = process.env.TEST_CUSTOMER2_EMAIL?.trim();
    const secondPass = process.env.TEST_CUSTOMER2_PASSWORD?.trim();
    if (!secondEmail || !secondPass) {
      record('Klienti nuk sheh porositë e tjetrit', 'nuk u testua', 'Mungon TEST_CUSTOMER2_*');
    } else {
      await signIn(other, secondEmail, secondPass);
      const { data: orders } = await other.from('orders').select('id');
      const leaked = deliveryOrderId && orders?.some(o => o.id === deliveryOrderId);
      record('Klienti nuk sheh porositë e tjetrit', leaked ? 'dështoi' : 'kaloi');
      await other.auth.signOut();
    }
  }

  // Profili
  {
    const testName = `${TEST_MARKER} Emër`;
    const { error } = await customer
      .from('profiles')
      .update({ full_name: testName, phone: PHONE_OK })
      .eq('id', (await customer.auth.getUser()).data.user.id);
    const { data: prof } = await customer
      .from('profiles')
      .select('full_name, phone')
      .eq('id', (await customer.auth.getUser()).data.user.id)
      .single();
    if (!error && prof?.full_name === testName && prof?.phone === PHONE_OK) {
      record('Profili (emri, telefoni) ruhet', 'kaloi');
    } else {
      record('Profili (emri, telefoni) ruhet', 'dështoi', error?.message);
    }
  }

  await customer.auth.signOut();
  printTable();
  const failed = results.some(r => r.status === 'dështoi');
  process.exit(failed ? 1 : 0);
}

function printTable() {
  console.log('\n--- Përmbledhje ---');
  for (const r of results) {
    console.log(`${r.status.padEnd(14)} ${r.name}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});