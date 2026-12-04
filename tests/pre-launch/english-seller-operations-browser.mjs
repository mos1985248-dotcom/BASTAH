// Local browser fixture. All seller API reads and writes are mocked;
// no messages, shipments, payment setup or checkouts leave localhost.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base="http://localhost:3000";
const {chromium}=createRequire(process.env.BROWSER_FIXTURE_DEPS+"/package.json")("playwright");
const browser=await chromium.launch({executablePath:process.env.BASTAH_TEST_CHROMIUM||undefined});
const now="2026-10-03T00:00:00.000Z";
const paid="c"+"a".repeat(24),pending="c"+"b".repeat(24);
try{
  for(const width of [390,1440]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
    page.setDefaultTimeout(11000);
    const order={id:"fixture-order",orderNumber:"BM-FIXTURE",status:"PENDING",paymentStatus:"PENDING",paymentMethod:"CASH_ON_DELIVERY",fulfillmentMethod:"DELIVERY",
      total:28,createdAt:now,shippingName:"Fixture buyer",shippingPhone:"0000000000",shippingCity:"الرياض",shippingAddress:"Fixture address",
      buyer:{name:"Fixture buyer"},items:[{id:"item-1",nameAr:"تمر",nameEn:"Dates",quantity:1,price:28,total:28}],store:{id:"seller-store"},shipments:[]};
    const zones=[],connected=[],changes=[];
    let selectedCourier=null,checkout=null,verification=0;
    let bank={enabled:false,accountHolder:null,bankName:null,ibanPreview:null};
    let gateway={configured:false,pending:false,connected:false,mode:"test",publishableKey:null};
    page.on("dialog",dialog=>dialog.accept());
    await page.route("**/*",async route=>{
      const req=route.request(),url=new URL(req.url()),{pathname}=url,method=req.method();
      if(url.origin!==base)return route.abort();
      if(!pathname.startsWith("/api/"))return route.continue();
      const json=(data,status=200)=>route.fulfill({json:data,status});
      const payload=()=>req.postDataJSON();
      if(pathname==="/api/auth/me")return json({user:{id:"fixture-seller",name:"Fixture seller",role:"SELLER",store:{id:"seller-store",slug:"seller-fixture",status:"ACTIVE"}}});
      if(pathname==="/api/auth/terms")return json({acceptedAt:now});
      if(pathname==="/api/orders"){
        assert.equal(url.searchParams.get("view"),"seller");
        const filter=url.searchParams.get("status");
        return json({orders:!filter||order.status===filter?[order]:[],pagination:{pages:1}});
      }
      if(pathname==="/api/orders/fixture-private")return json({order:{...order,orderNumber:"PRIVATE FIXTURE",store:{id:"other-store"}}});
      if(pathname==="/api/orders/fixture-order"){
        if(method==="PATCH"){
          const props=payload();changes.push(props.status);order.status=props.status;
          if(props.status==="SHIPPED")order.shipments=[{id:"local-shipment",trackingNumber:props.trackingNumber,carrier:props.carrier}];
          if(props.status==="DELIVERED")order.paymentStatus="PAID";
        }
        return json({order});
      }
      if(pathname==="/api/orders/fixture-order/courier"){
        if(method==="POST"){assert.deepEqual(payload(),{courierId:"fixture-courier"});selectedCourier={courierName:"Fixture courier",status:"ASSIGNED"};return json({waUrl:"https://wa.me/000000000"});}
        return json({city:"الرياض",couriers:[{id:"fixture-courier",name:"Fixture courier"}],current:selectedCourier});
      }
      if(pathname==="/api/stores/shipping"){
        if(method==="POST"){assert.deepEqual(payload(),{carrier:"ARAMEX"});connected.push({id:"fixture-carrier",carrier:"ARAMEX",isActive:true,lastTestOk:null,customProviderId:null});return json({},201);}
        return json({connected,supported:[{carrier:"ARAMEX",displayNameAr:"أرامكس"}],customProviders:[],platformFees:{basitaShippingFee:3,codFee:10}});
      }
      if(pathname==="/api/stores/shipping/fixture-carrier"){
        if(method==="DELETE")connected.length=0;else Object.assign(connected[0],payload());
        return json({});
      }
      if(pathname==="/api/stores/shipping-zones"){
        if(method==="POST"){
          const zone=payload();assert.deepEqual(zone.regions,["الرياض","جدة"]);
          zones.push({id:"fixture-zone",...zone,isActive:true});return json({},201);
        }
        return json({zones});
      }
      if(pathname==="/api/stores/shipping-zones/fixture-zone"){
        if(method==="DELETE")zones.length=0;else Object.assign(zones[0],payload());
        return json({});
      }
      if(pathname==="/api/subscription")return json({subscription:{plan:"FREE",status:"ACTIVE",billingCycle:"monthly",startDate:now,endDate:null,gracePeriodEndsAt:null,pricePerMonth:0},
        promotion:null,planConfig:null,invoices:[{id:paid,plan:"GROWTH",billingCycle:"monthly",status:"PAID",periodYear:2026,periodMonth:10,amount:99,vatRate:null,vatAmount:null,createdAt:now,paidAt:now},{id:pending,plan:"GROWTH",billingCycle:"monthly",status:"PENDING",periodYear:2026,periodMonth:11,amount:99,createdAt:now,moyasarTxnId:"fixture-provider-id"}]});
      if(pathname==="/api/subscription/plans")return json({plans:[{plan:"FREE",nameAr:"بداية",priceMonthly:0,priceYearly:0,maxProducts:3},{plan:"STARTER",nameAr:"نمو",priceMonthly:49,priceYearly:499,maxProducts:20}]});
      if(pathname==="/api/subscription/checkout"){checkout=payload();return json({requiresPayment:true,paymentUrl:"https://untrusted.example.test/"});}
      if(pathname==="/api/subscription/verify-payment"){verification++;assert.deepEqual(payload(),{invoiceId:pending});return json({invoiceStatus:"PENDING"});}
      if(pathname==="/api/stores/bank-transfer"){
        if(method==="POST"){assert.deepEqual(payload(),{iban:"SA"+"0".repeat(22),accountHolder:"Fixture holder",bankName:"Fixture bank"});bank={enabled:true,accountHolder:"Fixture holder",bankName:"Fixture bank",ibanPreview:"SA••••0000"};}
        if(method==="DELETE")bank={enabled:false,accountHolder:null,bankName:null,ibanPreview:null};
        return json(bank);
      }
      if(pathname==="/api/stores/payment-gateway"){
        if(method==="POST"&&payload().secretKey){assert.deepEqual(payload(),{publishableKey:"pk_test_fixture",secretKey:"sk_test_fixture"});gateway={configured:true,pending:true,connected:false,mode:"test",publishableKey:"pk_test_fixture"};}
        return json(gateway);
      }
      if(pathname.endsWith("/verification-code"))return json({verification:{code:"123456",expiresAt:new Date(Date.now()+60000).toISOString()}});
      return json({error:"Unexpected local fixture request"},501);
    });
    const go=path=>page.goto(base+path,{waitUntil:"domcontentloaded"});
    const button=(name)=>page.getByRole("button",{name,exact:true});
    await go("/en/seller/orders");
    const nav=page.getByRole("navigation",{name:"Seller navigation"});
    for(const section of ["Orders","Shipping","Billing","Settings"])await nav.getByRole("link",{name:section,exact:true}).waitFor();
    await page.getByRole("link",{name:"View order BM-FIXTURE"}).click();
    await button("Start preparing").click();
    await button("Assign courier and prepare WhatsApp message").click();
    await page.getByRole("link",{name:"Open WhatsApp to send the message"}).waitFor();
    await page.getByLabel("Tracking number",{exact:true}).fill("TEST-123");
    await page.getByLabel("Carrier",{exact:true}).fill("Fixture carrier");
    await button("Mark as shipped").click();
    await button("Mark as delivered").click();
    await button("Confirm change").click();
    await page.getByText("Order status:",{exact:false}).filter({hasText:"Delivered"}).waitFor();
    assert.deepEqual(changes,["PROCESSING","SHIPPED","DELIVERED"]);
    assert.equal(order.shipments[0].trackingNumber,"TEST-123");
    await go("/en/seller/orders/fixture-private");
    await page.getByRole("alert").filter({hasText:"unavailable in your seller workspace"}).waitFor();
    assert.equal(await page.getByText("PRIVATE FIXTURE").count(),0);

    await nav.getByRole("link",{name:"Shipping",exact:true}).click();
    await button("Connect Aramex").click();
    await button("Disable carrier").click();
    await button("Enable carrier").waitFor();
    await button("Add shipping zone").click();
    await page.getByLabel("Zone name").fill("Fixture local delivery");
    await page.getByLabel("Cities or regions").fill("الرياض\nجدة");
    await page.getByLabel("Shipping price (SAR)").fill("12.5");
    await button("Save zone").click();
    await page.getByText("Fixture local delivery",{exact:true}).waitFor();
    await button("Edit zone").click();
    await page.getByLabel("Shipping price (SAR)").fill("14");
    await button("Save zone").click();
    await page.getByText("Shipping zone saved.",{exact:true}).waitFor();
    assert.equal(zones[0].price,14);
    await button("Delete zone").click();
    await page.getByText("No shipping zones yet.",{exact:true}).waitFor();
    assert.equal(await page.getByRole("link",{name:"Manage stall pickup and location"}).getAttribute("href"),"/en/seller/settings#pickup");

    await nav.getByRole("link",{name:"Billing",exact:true}).click();
    await page.getByRole("heading",{name:"Subscription and billing"}).waitFor();
    await page.getByRole("link",{name:/View receipt INV-/}).click();
    await page.getByRole("heading",{name:/receipt/i,level:1}).waitFor();
    await nav.getByRole("link",{name:"Billing",exact:true}).click();
    await page.getByRole("link",{name:/Check status of INV-/}).click();
    await page.getByText(/Your payment is not confirmed yet/).waitFor();
    assert.equal(verification,1);
    await page.getByRole("link",{name:"Back to billing",exact:true}).click();
    await page.locator("#plan-options-title").waitFor();
    await page.locator("select").filter({has:page.getByRole("option",{name:/Growth/})}).selectOption("STARTER");
    await button("Review change").click();
    assert.equal(checkout,null);
    await button("Continue to Moyasar").click();
    await page.getByRole("alert").filter({hasText:"couldn’t verify the payment link"}).waitFor();
    assert.deepEqual(checkout,{plan:"STARTER",billingCycle:"monthly",locale:"en"});
    assert.equal(new URL(page.url()).origin,base);

    await go("/en/seller/settings/payments");
    await page.getByLabel("Saudi IBAN",{exact:true}).fill("SA"+"0".repeat(22));
    await page.getByLabel("Account holder",{exact:true}).fill("Fixture holder");
    await page.getByLabel("Bank name",{exact:true}).fill("Fixture bank");
    await button("Enable bank transfer").click();
    await button("Disable bank transfer").waitFor();
    assert.equal(await page.getByText("SA••••0000",{exact:true}).count(),1);
    await button("Disable bank transfer").click();
    await button("Enable bank transfer").waitFor();
    await page.getByLabel("Publishable key",{exact:true}).fill("pk_test_fixture");
    await page.getByLabel("Secret key",{exact:true}).fill("sk_test_fixture");
    await button("Connect Moyasar").click();
    await button("Show verification code").click();
    await page.getByText("123456",{exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.close();
  }
  console.log("Seller operations passed in English at 390/1440px: order status, receipt guards, courier preparation, shipping zones, invoices, checkout review, bank transfer and gateway setup.");
}finally{await browser.close();}
