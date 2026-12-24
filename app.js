const DB='cafeteria-medical-v1',STORE='data';let state={products:[],sales:[],purchases:[],expenses:[],payments:[],rawMaterials:[],productions:[]},cart=[];
const $=id=>document.getElementById(id),money=n=>(Number(n)||0).toFixed(2)+' د.أ',today=()=>new Date().toISOString().slice(0,10),uid=()=>crypto.randomUUID();
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',2600)}
function openDB(){return new Promise((res,rej)=>{let q=indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore(STORE);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function save(){let db=await openDB();return new Promise((res,rej)=>{let tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(state,'main');tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}
async function load(){let db=await openDB();state=await new Promise((res,rej)=>{let q=db.transaction(STORE).objectStore(STORE).get('main');q.onsuccess=()=>res(q.result||state);q.onerror=()=>rej(q.error)});state.rawMaterials ||= [];state.productions ||= [];state.products ||= [];state.sales ||= [];state.purchases ||= [];state.expenses ||= [];state.payments ||= [];render()}
function nav(){document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button,.page').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.page).classList.add('active');render()})}
function opts(){let html=state.products.map(p=>`<option value="${p.id}">${esc(p.name)} — ${money(p.price)} (المتاح ${p.qty})</option>`).join('');$('saleProduct').innerHTML=html}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function render(){opts();document.querySelectorAll('.pl-product').forEach(sel=>{let old=sel.value;sel.innerHTML=purchaseProductOptions(old)});$('today').textContent=new Date().toLocaleDateString('ar-JO');$('net').textContent=navigator.onLine?'● متصل':'● دون إنترنت';
let ds=state.sales.filter(x=>x.date===today()),total=ds.reduce((a,x)=>a+x.total,0),cost=ds.reduce((a,x)=>a+x.cost,0),exp=state.expenses.filter(x=>x.date===today()).reduce((a,x)=>a+x.amount,0);
$('stats').innerHTML=[['مبيعات اليوم',money(total)],['مجمل ربح اليوم',money(total-cost)],['مصروفات اليوم',money(exp)],['عدد الأصناف',state.products.length]].map(x=>`<div class="stat">${x[0]}<b>${x[1]}</b></div>`).join('');
$('alerts').innerHTML=[...state.products.filter(p=>p.qty<=p.min||p.expiry&&p.expiry<=today()).map(p=>`<div class="item"><span>${esc(p.name)}<small class="muted"> • منتج جاهز</small></span><b class="danger">${p.qty<=p.min?'مخزون منخفض':'قارب الانتهاء'}</b></div>`),...(state.rawMaterials||[]).filter(m=>m.qty<=m.min).map(m=>`<div class="item"><span>${esc(m.name)}<small class="muted"> • مادة خام</small></span><b class="danger">مخزون منخفض</b></div>`)].join('')||'لا توجد تنبيهات حالياً';
$('recent').innerHTML=state.sales.slice(-5).reverse().map(invoice).join('')||'لا توجد فواتير بعد';
$('todayInvoices').innerHTML=ds.slice().reverse().map(invoice).join('')||'لا توجد فواتير اليوم';
$('productList').innerHTML=state.products.filter(p=>(p.name+' '+p.barcode).includes($('productSearch').value)).map(p=>`<div class="item"><div><b>${esc(p.name)}</b><div class="muted">${esc(p.barcode||'بدون باركود')} • تكلفة ${money(p.cost)} • بيع ${money(p.price)} • صلاحية ${p.expiry||'—'}</div></div><div><b>${p.qty} ${esc(p.unit)}</b><button onclick="editProduct('${p.id}')">تعديل</button></div></div>`).join('');
$('purchaseList').innerHTML=state.purchases.slice().reverse().map(x=>{let lines=x.items||[{productName:x.productName,qty:x.qty,cost:x.cost,total:x.total}];return `<div class="item"><div><b>فاتورة ${esc(x.invoiceNo||x.id.slice(-6))} — ${esc(x.supplier)}</b><div class="muted">${esc(x.date)} • ${lines.map(i=>esc(i.productName)+' × '+i.qty).join('، ')}</div></div><b>${money(x.total)} <small class="muted">(مدفوع ${money(x.paid)} • متبقي ${money(x.total-x.paid)})</small></b></div>`}).join('')||'لا توجد فواتير مشتريات بعد';
$('expenseList').innerHTML=state.expenses.slice().reverse().map(x=>`<div class="item"><span>${esc(x.name)} <small class="muted">${x.date} • ${esc(x.cat)}</small></span><b>${money(x.amount)}</b></div>`).join('');
let cd={},sd={};state.sales.filter(x=>x.payment==='credit').forEach(x=>cd[x.customer||'عميل غير محدد']=(cd[x.customer||'عميل غير محدد']||0)+x.total);state.purchases.forEach(x=>sd[x.supplier]=(sd[x.supplier]||0)+(x.total-(x.paid||0)));state.payments.forEach(x=>{let o=x.type==='customer'?cd:sd;o[x.name]=(o[x.name]||0)-x.amount});
$('customerDebts').innerHTML=Object.entries(cd).filter(x=>x[1]>.001).map(x=>`<div class="item">${esc(x[0])}<b>${money(x[1])}</b></div>`).join('')||'لا توجد ذمم عملاء';
$('supplierDebts').innerHTML=Object.entries(sd).filter(x=>x[1]>.001).map(x=>`<div class="item">${esc(x[0])}<b>${money(x[1])}</b></div>`).join('')||'لا توجد ذمم موردين';
renderWarehouse();renderRecipes();renderProduction();drawCart()}
function invoice(x){return `<div class="item"><div><b>فاتورة #${esc(x.id.slice(-6))}</b><div class="muted">${x.date} • ${x.payment==='credit'?'آجل':x.payment==='card'?'بطاقة':'نقدي'}</div></div><b>${money(x.total)}</b><button onclick="showInvoice('${x.id}')">عرض</button></div>`}
function showInvoice(id){let x=state.sales.find(s=>s.id===id);if(!x)return;let w=window.open('','_blank');w.document.write(`<html dir="rtl"><meta charset="utf-8"><title>فاتورة</title><h2>كفتيريا المركز الطبي</h2><p>فاتورة رقم ${esc(x.id)}</p><p>${x.date}</p><table><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>${x.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${i.qty}</td><td>${money(i.price)}</td><td>${money(i.qty*i.price)}</td></tr>`).join('')}</table><h3>الإجمالي: ${money(x.total)}</h3><p>طريقة الدفع: ${x.payment}</p><script>window.print()<\/script></html>`)}
$('saveProduct').onclick=async()=>{let name=$('pName').value.trim();if(!name)return toast('أدخل اسم الصنف');let p={id:uid(),name,barcode:$('pBarcode').value.trim(),cat:$('pCat').value,unit:$('pUnit').value||'قطعة',cost:+$('pCost').value,price:+$('pPrice').value,qty:+$('pQty').value,min:+$('pMin').value,expiry:$('pExpiry').value};let old=state.products.find(x=>x.barcode&&x.barcode===p.barcode);if(old){Object.assign(old,p,{id:old.id});}else state.products.push(p);await save();['pName','pBarcode','pCat','pCost','pPrice','pExpiry'].forEach(id=>$(id).value='');render();toast('تم حفظ الصنف')};
window.editProduct=id=>{let p=state.products.find(x=>x.id===id);if(!p)return;$('pName').value=p.name;$('pBarcode').value=p.barcode;$('pCat').value=p.cat;$('pUnit').value=p.unit;$('pCost').value=p.cost;$('pPrice').value=p.price;$('pQty').value=p.qty;$('pMin').value=p.min;$('pExpiry').value=p.expiry;state.products=state.products.filter(x=>x.id!==id);save().then(render)};
$('addSale').onclick=()=>{let p=state.products.find(x=>x.id===$('saleProduct').value),q=+$('saleQty').value;if(!p||q<1)return toast('اختر صنفاً وكمية صحيحة');let line=cart.find(x=>x.id===p.id);if(line)line.qty+=q;else cart.push({id:p.id,name:p.name,qty:q,price:p.price,cost:p.cost});drawCart()};
$('saleSearch').oninput=()=>{let v=$('saleSearch').value.toLowerCase(),p=state.products.find(x=>x.barcode===v||x.name.toLowerCase().includes(v));if(p)$('saleProduct').value=p.id};
function drawCart(){$('cart').innerHTML=cart.map((x,i)=>`<div class="item"><span>${esc(x.name)} × ${x.qty}</span><b>${money(x.qty*x.price)}</b><button onclick="cart.splice(${i},1);drawCart()">حذف</button></div>`).join('');$('saleTotal').textContent='الإجمالي: '+money(Math.max(0,cart.reduce((a,x)=>a+x.qty*x.price,0)-+$('discount').value))}
$('discount').oninput=drawCart;
$('finishSale').onclick=async()=>{if(!cart.length)return toast('السلة فارغة');for(let x of cart){let p=state.products.find(p=>p.id===x.id);if(!p||p.qty<x.qty)return toast('الكمية غير متوفرة: '+x.name)}let sub=cart.reduce((a,x)=>a+x.qty*x.price,0),discount=Math.max(0,+$('discount').value),total=Math.max(0,sub-discount);if(discount>sub)return toast('الخصم أكبر من الإجمالي');let s={id:uid(),date:today(),items:cart.map(x=>({...x})),subtotal:sub,discount,total,cost:cart.reduce((a,x)=>a+x.qty*x.cost,0),payment:$('payment').value,customer:$('customer').value.trim()};cart.forEach(x=>state.products.find(p=>p.id===x.id).qty-=x.qty);state.sales.push(s);cart=[];$('customer').value='';$('discount').value=0;await save();render();toast('تم حفظ الفاتورة')};
function purchaseProductOptions(selected=''){return '<option value="">اختر المادة الخام</option>'+state.rawMaterials.map(p=>`<option value="${p.id}" ${p.id===selected?'selected':''}>${esc(p.name)} — ${esc(p.unit||'وحدة')}</option>`).join('')}
let purchaseLineSeq=0,purchasePaymentSeq=0;
function addPurchaseLine(){let id=++purchaseLineSeq,wrap=document.createElement('div');wrap.className='purchase-line';wrap.dataset.line=id;wrap.innerHTML=`<div class="line-title"><b>صنف جديد</b><button type="button" class="remove-line" aria-label="حذف الصنف">حذف</button></div><div class="grid"><label><span>الصنف</span><select class="pl-product">${purchaseProductOptions()}</select></label><label><span>الكمية</span><input class="pl-qty" type="number" min="0.001" step="0.001" value="1"></label><label><span>تكلفة الوحدة (د.أ)</span><input class="pl-cost" type="number" min="0" step="0.001" placeholder="0.000"></label><label><span>إجمالي الصنف</span><input class="pl-total" value="0.00 د.أ" readonly></label></div>`;$('purchaseItems').append(wrap);wrap.querySelector('.remove-line').onclick=()=>{wrap.remove();updatePurchaseTotals()};wrap.querySelectorAll('select,input').forEach(el=>el.addEventListener('input',updatePurchaseTotals));}
function addPurchasePayment(){let wrap=document.createElement('div');wrap.className='purchase-line payment-line';wrap.innerHTML=`<div class="line-title"><b>دفعة</b><button type="button" class="remove-line">حذف</button></div><div class="grid"><label><span>طريقة الدفع</span><select class="pp-method"><option value="cash">نقداً</option><option value="bank">تحويل بنكي</option><option value="card">بطاقة بنكية</option><option value="cheque">شيك</option></select></label><label><span>المبلغ المدفوع (د.أ)</span><input class="pp-amount" type="number" min="0" step="0.001" value="0"></label><label><span>تاريخ الدفع</span><input class="pp-date" type="date" value="${today()}"></label><label><span>رقم مرجع / الحوالة</span><input class="pp-ref" placeholder="اختياري"></label></div>`;$('purchasePayments').append(wrap);wrap.querySelector('.remove-line').onclick=()=>{wrap.remove();updatePurchaseTotals()};wrap.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',updatePurchaseTotals));}
function updatePurchaseTotals(){let total=0;document.querySelectorAll('.purchase-line:not(.payment-line)').forEach(row=>{let qty=+row.querySelector('.pl-qty').value||0,cost=+row.querySelector('.pl-cost').value||0,line=qty*cost;total+=line;row.querySelector('.pl-total').value=money(line)});let paid=0;document.querySelectorAll('.payment-line').forEach(row=>paid+=Math.max(0,+row.querySelector('.pp-amount').value||0));$('purchaseGrandTotal').textContent=money(total);$('paymentInvoiceTotal').textContent=money(total);$('paymentPaidTotal').textContent=money(paid);$('paymentRemaining').textContent=money(Math.max(0,total-paid));$('paymentRemaining').classList.toggle('danger',paid<total);return {total,paid}}
$('addPurchaseItem').onclick=addPurchaseLine;$('addPurchasePayment').onclick=addPurchasePayment;
addPurchaseLine();addPurchasePayment();$('purchaseDate').value=today();
$('savePurchase').onclick=async()=>{let supplier=$('supplier').value.trim();if(!supplier)return toast('أدخل اسم المورد أولاً');let items=[],invalid=false;document.querySelectorAll('#purchaseItems .purchase-line').forEach(row=>{let id=row.querySelector('.pl-product').value,p=state.rawMaterials.find(x=>x.id===id),qty=+row.querySelector('.pl-qty').value,cost=+row.querySelector('.pl-cost').value;if(!p||qty<=0||cost<0||!Number.isFinite(cost)){invalid=true;return}items.push({productId:p.id,productName:p.name,qty,cost,total:qty*cost})});if(invalid||!items.length)return toast('أكمل الصنف والكمية وتكلفة الوحدة لكل سطر');let {total,paid}=updatePurchaseTotals();if(total<=0)return toast('إجمالي الفاتورة يجب أن يكون أكبر من صفر');if(paid-total>0.0001)return toast('إجمالي الدفعات أكبر من قيمة الفاتورة');let paymentDetails=[];document.querySelectorAll('#purchasePayments .payment-line').forEach(row=>{let amount=+row.querySelector('.pp-amount').value||0;if(amount>0)paymentDetails.push({method:row.querySelector('.pp-method').value,amount,date:row.querySelector('.pp-date').value||today(),reference:row.querySelector('.pp-ref').value.trim()})});items.forEach(line=>{let p=state.rawMaterials.find(x=>x.id===line.productId);p.qty=(+p.qty||0)+line.qty;p.cost=line.cost});let purchase={id:uid(),invoiceNo:$('purchaseInvoiceNo').value.trim(),date:$('purchaseDate').value||today(),supplier,items,total,paid,paymentDetails,notes:$('purchaseNotes').value.trim()};state.purchases.push(purchase);await save();$('supplier').value='';$('purchaseInvoiceNo').value='';$('purchaseNotes').value='';$('purchaseItems').innerHTML='';$('purchasePayments').innerHTML='';addPurchaseLine();addPurchasePayment();$('purchaseDate').value=today();render();toast('تم حفظ فاتورة المواد الخام وتحديث المستودع')};
// Raw-material warehouse, recipes and production workflow
function renderWarehouse(){if(!$('rawList'))return;$('rawList').innerHTML=state.rawMaterials.map(m=>`<div class="item"><div><b>${esc(m.name)}</b><div class="muted">تكلفة ${(+m.cost||0).toFixed(4)} د.أ لكل ${esc(m.unit)}</div></div><div><b>${(+m.qty||0)} ${esc(m.unit)}</b><small class="${m.qty<=m.min?'danger':'muted'}">${m.qty<=m.min?' • مخزون منخفض':''}</small></div></div>`).join('')||'لا توجد مواد خام. أضف أول مادة من النموذج أعلاه.'}
$('saveRaw').onclick=async()=>{let name=$('rmName').value.trim(),unit=$('rmUnit').value,cost=+$('rmCost').value,min=+$('rmMin').value;if(!name||cost<0)return toast('أدخل اسم المادة وتكلفتها');let old=state.rawMaterials.find(x=>x.name.toLowerCase()===name.toLowerCase());if(old){old.unit=unit;old.cost=cost;old.min=min}else state.rawMaterials.push({id:uid(),name,unit,cost,min,qty:0});await save();$('rmName').value='';$('rmCost').value='';render();toast('تم حفظ المادة الخام')};
let recipePartSeq=0;
function rawOptions(){return '<option value="">اختر المادة الخام</option>'+state.rawMaterials.map(m=>`<option value="${m.id}">${esc(m.name)} (${esc(m.unit)})</option>`).join('')}
function addRecipePart(){let w=document.createElement('div');w.className='purchase-line recipe-part';w.innerHTML=`<div class="line-title"><b>مكوّن</b><button type="button" class="remove-line">حذف</button></div><div class="grid"><label><span>المادة الخام</span><select class="rp-raw">${rawOptions()}</select></label><label><span>الكمية لكل منتج</span><input class="rp-qty" type="number" min="0.0001" step="0.0001" placeholder="مثال: 10"></label></div>`;$('recipeParts').append(w);w.querySelector('.remove-line').onclick=()=>w.remove()}
$('addRecipePart').onclick=addRecipePart;addRecipePart();
$('saveRecipe').onclick=async()=>{let name=$('recipeName').value.trim(),price=+$('recipePrice').value,unit=$('recipeUnit').value.trim()||'كاسة',parts=[];document.querySelectorAll('.recipe-part').forEach(w=>{let rawId=w.querySelector('.rp-raw').value,qty=+w.querySelector('.rp-qty').value,raw=state.rawMaterials.find(x=>x.id===rawId);if(raw&&qty>0)parts.push({rawId,name:raw.name,unit:raw.unit,qty})});if(!name||price<0||!parts.length)return toast('أدخل اسم المنتج والسعر ومكوّناً واحداً على الأقل');let p=state.products.find(x=>x.name.toLowerCase()===name.toLowerCase());if(p){p.price=price;p.unit=unit;p.recipe=parts;p.isRecipe=true}else state.products.push({id:uid(),name,barcode:'',cat:'مشروبات',unit,cost:0,price,qty:0,min:0,expiry:'',recipe:parts,isRecipe:true});await save();$('recipeName').value='';$('recipePrice').value='';$('recipeParts').innerHTML='';addRecipePart();render();toast('تم حفظ المنتج ووصفته')};
function renderRecipes(){if(!$('recipeList'))return;let list=state.products.filter(p=>p.isRecipe);$('recipeList').innerHTML=list.map(p=>{let cost=(p.recipe||[]).reduce((a,r)=>a+(state.rawMaterials.find(m=>m.id===r.rawId)?.cost||0)*r.qty,0);return `<div class="item"><div><b>${esc(p.name)}</b><div class="muted">${(p.recipe||[]).map(r=>esc(r.name)+' '+r.qty+' '+esc(r.unit)).join(' • ')}</div><small class="muted">تكلفة الوصفة التقديرية: ${money(cost)} • سعر البيع: ${money(p.price)}</small></div><b>المخزون الجاهز: ${p.qty} ${esc(p.unit)}</b></div>`}).join('')||'لم تتم إضافة وصفات بعد';let select=$('makeProduct');if(select){let old=select.value;select.innerHTML=list.map(p=>`<option value="${p.id}">${esc(p.name)} — متوفر ${p.qty}</option>`).join('');if(list.some(p=>p.id===old))select.value=old;updateMakePreview()}}
function updateMakePreview(){if(!$('makePreview'))return;let p=state.products.find(x=>x.id===$('makeProduct').value),q=Math.max(1,+$('makeQty').value||1);if(!p){$('makePreview').innerHTML='أنشئ وصفة منتج أولاً.';return}$('makePreview').innerHTML='<b>المواد المطلوبة للتصنيع</b>'+ (p.recipe||[]).map(r=>{let raw=state.rawMaterials.find(m=>m.id===r.rawId);return `<div class="item"><span>${esc(r.name)} × ${(r.qty*q).toFixed(3)} ${esc(r.unit)}</span><b class="${raw&&raw.qty<r.qty*q?'danger':''}">المتوفر: ${raw?(+raw.qty).toFixed(3):0}</b></div>`}).join('')}
$('makeProduct').onchange=updateMakePreview;$('makeQty').oninput=updateMakePreview;
$('makeNow').onclick=async()=>{let p=state.products.find(x=>x.id===$('makeProduct').value),q=+$('makeQty').value;if(!p||!p.recipe?.length||q<1||!Number.isInteger(q))return toast('اختر منتجاً وأدخل كمية صحيحة');for(let r of p.recipe){let m=state.rawMaterials.find(x=>x.id===r.rawId);if(!m||m.qty+1e-9<r.qty*q)return toast('المادة غير كافية: '+r.name)}let cost=0;p.recipe.forEach(r=>{let m=state.rawMaterials.find(x=>x.id===r.rawId);m.qty-=r.qty*q;cost+=r.qty*q*(+m.cost||0)});p.qty=(+p.qty||0)+q;p.cost=cost/q;state.productions.push({id:uid(),date:today(),productId:p.id,productName:p.name,qty:q,cost});await save();$('makeQty').value=1;render();toast('تم التصنيع وخصم المواد الخام وإضافة المنتج للمخزون')};
function renderProduction(){if(!$('productionList'))return;$('productionList').innerHTML=state.productions.slice().reverse().map(x=>`<div class="item"><span><b>${esc(x.productName)}</b><small class="muted">${x.date} • تكلفة الوحدة ${money(x.cost)}</small></span><b>${x.qty} وحدة</b></div>`).join('')||'لا توجد عمليات تصنيع بعد'}
$('saveExpense').onclick=async()=>{let name=$('expName').value.trim(),amount=+$('expAmount').value;if(!name||amount<=0)return toast('أدخل البيان والمبلغ');state.expenses.push({id:uid(),date:today(),name,cat:$('expCat').value,amount});await save();render();toast('تم حفظ المصروف')};
$('payDebt').onclick=async()=>{let name=$('debtName').value.trim(),amount=+$('debtAmount').value;if(!name||amount<=0)return toast('أدخل الاسم والمبلغ');state.payments.push({id:uid(),date:today(),type:$('debtType').value,name,amount});await save();render();toast('تم تسجيل الدفعة')};
$('runReport').onclick=()=>{let a=$('fromDate').value||'0000-01-01',b=$('toDate').value||'9999-12-31',sales=state.sales.filter(x=>x.date>=a&&x.date<=b),purchases=state.purchases.filter(x=>x.date>=a&&x.date<=b),expenses=state.expenses.filter(x=>x.date>=a&&x.date<=b),rev=sales.reduce((s,x)=>s+x.total,0),cogs=sales.reduce((s,x)=>s+x.cost,0),ex=expenses.reduce((s,x)=>s+x.amount,0),pur=purchases.reduce((s,x)=>s+x.total,0);$('reportResult').innerHTML=`<div class="cards">${[['المبيعات',rev],['تكلفة البضاعة المباعة',cogs],['مجمل الربح',rev-cogs],['المصروفات',ex],['صافي الربح',rev-cogs-ex],['المشتريات',pur]].map(x=>`<div class="stat">${x[0]}<b>${money(x[1])}</b></div>`).join('')}</div><p class="muted">صافي الربح هنا = المبيعات − تكلفة البضاعة المباعة − المصروفات. المشتريات ليست كلها مصروفاً فورياً.</p>`};
$('exportBtn').onclick=()=>download(JSON.stringify(state,null,2),'cafeteria-backup-'+today()+'.json','application/json');
$('importFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let v=JSON.parse(await f.text());if(!v.products||!v.sales)throw Error();if(!confirm('سيتم استبدال البيانات الحالية. هل أنت متأكد؟'))return;state=v;await save();render();toast('تمت الاستعادة')}catch{toast('ملف النسخة الاحتياطية غير صالح')}};
function download(data,name,type){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$('printBtn').onclick=()=>window.print();
$('scanBtn').onclick=async()=>{if(!('BarcodeDetector'in window))return toast('المتصفح لا يدعم مسح الباركود؛ استخدم قارئاً خارجياً يكتب في خانة البحث');try{let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}),v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.srcObject=stream;let panel=document.createElement('div');panel.className='panel';panel.append(v);let stop=document.createElement('button');stop.textContent='إغلاق الكاميرا';panel.append(stop);$('sales').prepend(panel);stop.onclick=()=>{stream.getTracks().forEach(t=>t.stop());panel.remove()};let detector=new BarcodeDetector();let tick=async()=>{if(!panel.isConnected)return;try{let codes=await detector.detect(v);if(codes.length){$('saleSearch').value=codes[0].rawValue;$('saleSearch').dispatchEvent(new Event('input'));stream.getTracks().forEach(t=>t.stop());panel.remove();toast('تم التقاط الباركود')}}catch{}if(panel.isConnected)requestAnimationFrame(tick)};v.onloadeddata=tick}catch{toast('تعذر تشغيل الكاميرا؛ تحقق من صلاحية الكاميرا')}}
window.addEventListener('online',()=>render());window.addEventListener('offline',()=>render());nav();
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

// ---- Supabase cloud sync layer ----
const SUPABASE_URL = 'https://qvcegxyjwokxiihgvgjh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_7F1m6uPbJUd4lzF3A0oIlg_6mWPNSg_';
const cloud = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const ID_MAP_KEY = 'cafeteria_supabase_id_map_v1';
function cloudId(id) {
  if (!id) return crypto.randomUUID();
  const s = String(id);
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)) return s;
  let map={}; try { map=JSON.parse(localStorage.getItem(ID_MAP_KEY)||'{}'); } catch {}
  if (!map[s]) { map[s]=crypto.randomUUID(); localStorage.setItem(ID_MAP_KEY,JSON.stringify(map)); }
  return map[s];
}
function cloudToastError(prefix,error){ console.error(prefix,error); toast(prefix+': '+(error?.message||'خطأ غير معروف')); }
async function saveLocal(){
  const db=await openDB();
  return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(state,'main');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
}
async function upsertRows(table,rows){ if(!rows.length)return; const {error}=await cloud.from(table).upsert(rows,{onConflict:'id'}); if(error)throw new Error(table+': '+error.message); }
async function findOrCreateSupplier(name){
  if(!name)return null;
  const id=cloudId('supplier:'+name.trim().toLowerCase());
  const {error}=await cloud.from('suppliers').upsert({id,name:name.trim()},{onConflict:'id'});
  if(error)throw new Error('suppliers: '+error.message);
  return id;
}
async function save(){
  // Always retain a local safety copy before syncing.
  await saveLocal();
  if(!navigator.onLine){localStorage.setItem('cafeteria_cloud_sync_pending','1');return;}
  const products=(state.products||[]).map(p=>({id:cloudId(p.id),name:p.name,product_type:p.isRecipe?'prepared':'retail',category:p.cat||null,barcode:p.barcode||null,expiry_date:p.expiry||null,sale_price:+p.price||0,purchase_cost:+p.cost||0,stock_quantity:+p.qty||0,min_quantity:+p.min||0,unit:p.unit||'قطعة',is_active:true}));
  const materials=(state.rawMaterials||[]).map(m=>({id:cloudId(m.id),name:m.name,unit:m.unit||'وحدة',quantity:+m.qty||0,min_quantity:+m.min||0,average_cost:+m.cost||0}));
  await upsertRows('products',products);
  await upsertRows('raw_materials',materials);

  const suppliersByName={};
  const purchases=[]; const purchaseItems=[];
  for(const p of (state.purchases||[])){
    const supplierId=await findOrCreateSupplier(p.supplier);
    purchases.push({id:cloudId(p.id),invoice_number:p.invoiceNo||null,supplier_id:supplierId,invoice_date:p.date||today(),total:+p.total||0,paid:+p.paid||0,payment_method:(p.paymentDetails||[]).map(x=>x.method).filter(Boolean).join(', ')||null,notes:[p.notes||'',(p.paymentDetails||[]).length?'تفاصيل الدفعات: '+JSON.stringify(p.paymentDetails):''].filter(Boolean).join('\n')||null});
    (p.items||[]).forEach((it,i)=>purchaseItems.push({id:cloudId(it._cloudId||(it._cloudId= p.id+':purchase:'+i)),invoice_id:cloudId(p.id),item_type:'raw_material',material_id:cloudId(it.productId),product_id:null,quantity:+it.qty||0,unit_cost:+it.cost||0,line_total:+it.total||(+it.qty||0)*(+it.cost||0)}));
  }
  await upsertRows('purchase_invoices',purchases);
  await upsertRows('purchase_items',purchaseItems);

  const sales=(state.sales||[]).map(s=>({id:cloudId(s.id),invoice_number:String(s.id).slice(-12),invoice_date:(s.date||today())+'T12:00:00Z',customer_name:s.customer||null,subtotal:+s.subtotal||+s.total||0,discount:+s.discount||0,total:+s.total||0,paid:s.payment==='credit'?0:(+s.total||0),payment_method:s.payment||'cash'}));
  const salesItems=[];
  (state.sales||[]).forEach(s=>(s.items||[]).forEach((it,i)=>salesItems.push({id:cloudId(it._cloudId||(it._cloudId=s.id+':sale:'+i)),invoice_id:cloudId(s.id),product_id:cloudId(it.id),quantity:+it.qty||0,unit_price:+it.price||0,unit_cost:+it.cost||0,line_total:(+it.qty||0)*(+it.price||0)})));
  await upsertRows('sales_invoices',sales);
  await upsertRows('sales_items',salesItems);

  await upsertRows('expenses',(state.expenses||[]).map(x=>({id:cloudId(x.id),description:x.name,category:x.cat||null,amount:+x.amount||0,expense_date:x.date||today()})));
  await upsertRows('debt_payments',(state.payments||[]).map(x=>({id:cloudId(x.id),party_type:x.type==='customer'?'customer':'supplier',party_name:x.name,amount:+x.amount||0,payment_date:(x.date||today())+'T12:00:00Z',notes:null})));
  await upsertRows('production_batches',(state.productions||[]).map(x=>({id:cloudId(x.id),product_id:cloudId(x.productId),quantity:+x.qty||0,production_date:(x.date||today())+'T12:00:00Z',notes:'تكلفة الدفعة: '+(+x.cost||0)})));

  const recipes=(state.products||[]).filter(p=>p.isRecipe&&Array.isArray(p.recipe)&&p.recipe.length).map(p=>({id:cloudId('recipe:'+p.id),product_id:cloudId(p.id),instructions:null}));
  await upsertRows('recipes',recipes);
  const recipeItems=[];
  (state.products||[]).filter(p=>p.isRecipe&&Array.isArray(p.recipe)).forEach(p=>p.recipe.forEach((r,i)=>recipeItems.push({id:cloudId('recipe-item:'+p.id+':'+i+':'+r.rawId),recipe_id:cloudId('recipe:'+p.id),material_id:cloudId(r.rawId),quantity:+r.qty||0})));
  await upsertRows('recipe_items',recipeItems);
  localStorage.removeItem('cafeteria_cloud_sync_pending');
}
async function loadLocal(){
  const db=await openDB();
  state=await new Promise((resolve,reject)=>{const q=db.transaction(STORE).objectStore(STORE).get('main');q.onsuccess=()=>resolve(q.result||state);q.onerror=()=>reject(q.error);});
  state.rawMaterials||=[];state.productions||=[];state.products||=[];state.sales||=[];state.purchases||=[];state.expenses||=[];state.payments||=[];
}
async function load(){
  // Keep a recoverable snapshot of the previous local-only data before cloud hydration.
  try{const db=await openDB();const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(JSON.parse(JSON.stringify(state)),'pre-cloud-backup');}catch(e){console.warn('Could not snapshot local data',e)}
  const [pr,rm,si,sii,pi,pit,ex,dp,pb,sp,rc,ri]=await Promise.all([
    cloud.from('products').select('*'),cloud.from('raw_materials').select('*'),cloud.from('sales_invoices').select('*'),cloud.from('sales_items').select('*'),cloud.from('purchase_invoices').select('*'),cloud.from('purchase_items').select('*'),cloud.from('expenses').select('*'),cloud.from('debt_payments').select('*'),cloud.from('production_batches').select('*'),cloud.from('suppliers').select('*'),cloud.from('recipes').select('*'),cloud.from('recipe_items').select('*')
  ]);
  for(const r of [pr,rm,si,sii,pi,pit,ex,dp,pb,sp,rc,ri])if(r.error)throw r.error;
  const products=pr.data||[],materials=rm.data||[],salesInv=si.data||[],saleLines=sii.data||[],purchaseInv=pi.data||[],purchaseLines=pit.data||[],suppliers=sp.data||[],recipes=rc.data||[],recipeParts=ri.data||[];
  const supplierName=id=>suppliers.find(s=>s.id===id)?.name||'مورد';
  const recipeFor=productId=>{const rec=recipes.find(r=>r.product_id===productId);return rec?recipeParts.filter(x=>x.recipe_id===rec.id).map(x=>({rawId:x.material_id,name:materials.find(m=>m.id===x.material_id)?.name||'',unit:materials.find(m=>m.id===x.material_id)?.unit||'',qty:+x.quantity||0})):[]};
  state.products=products.map(p=>({id:p.id,name:p.name,barcode:p.barcode||'',cat:p.category||'',unit:p.unit||'قطعة',cost:+p.purchase_cost||0,price:+p.sale_price||0,qty:+p.stock_quantity||0,min:+p.min_quantity||0,expiry:p.expiry_date||'',isRecipe:p.product_type==='prepared',recipe:recipeFor(p.id)}));
  state.rawMaterials=materials.map(m=>({id:m.id,name:m.name,unit:m.unit,cost:+m.average_cost||0,qty:+m.quantity||0,min:+m.min_quantity||0}));
  state.sales=salesInv.map(s=>({id:s.id,date:(s.invoice_date||s.created_at||'').slice(0,10),customer:s.customer_name||'',subtotal:+s.subtotal||0,discount:+s.discount||0,total:+s.total||0,payment:s.payment_method||'cash',cost:saleLines.filter(i=>i.invoice_id===s.id).reduce((a,i)=>a+(+i.quantity||0)*(+i.unit_cost||0),0),items:saleLines.filter(i=>i.invoice_id===s.id).map(i=>({id:i.product_id,name:products.find(p=>p.id===i.product_id)?.name||'صنف',qty:+i.quantity||0,price:+i.unit_price||0,cost:+i.unit_cost||0}))}));
  state.purchases=purchaseInv.map(p=>({id:p.id,invoiceNo:p.invoice_number||'',date:p.invoice_date,supplier:supplierName(p.supplier_id),total:+p.total||0,paid:+p.paid||0,notes:p.notes||'',paymentDetails:[],items:purchaseLines.filter(i=>i.invoice_id===p.id).map(i=>({productId:i.material_id||i.product_id,productName:materials.find(m=>m.id===i.material_id)?.name||products.find(x=>x.id===i.product_id)?.name||'صنف',qty:+i.quantity||0,cost:+i.unit_cost||0,total:+i.line_total||0}))}));
  state.expenses=(ex.data||[]).map(x=>({id:x.id,date:x.expense_date,name:x.description,cat:x.category||'',amount:+x.amount||0}));
  state.payments=(dp.data||[]).map(x=>({id:x.id,date:(x.payment_date||'').slice(0,10),type:x.party_type==='customer'?'customer':'supplier',name:x.party_name,amount:+x.amount||0}));
  state.productions=(pb.data||[]).map(x=>({id:x.id,date:(x.production_date||'').slice(0,10),productId:x.product_id,productName:products.find(p=>p.id===x.product_id)?.name||'منتج',qty:+x.quantity||0,cost:0}));
  await saveLocal();render();
}
function showAuthScreen(){
  let old=document.getElementById('cloudAuth');if(old)return;
  const box=document.createElement('div');box.id='cloudAuth';box.dir='rtl';
  box.style='position:fixed;inset:0;z-index:9999;background:#f4f7f8;display:grid;place-items:center;padding:20px;font-family:inherit';
  box.innerHTML=`<form id="cloudLogin" style="background:white;width:min(420px,100%);padding:28px;border-radius:18px;box-shadow:0 12px 40px #0002;display:grid;gap:14px"><h2 style="margin:0">تسجيل دخول المدير</h2><p style="margin:0;color:#64748b">سجّل الدخول لمزامنة بيانات الكفتيريا بأمان.</p><label>البريد الإلكتروني<input id="cloudEmail" type="email" required autocomplete="username" style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box"></label><label>كلمة المرور<input id="cloudPassword" type="password" required autocomplete="current-password" style="display:block;width:100%;padding:12px;margin-top:6px;box-sizing:border-box"></label><button type="submit" class="primary" id="cloudLoginBtn">تسجيل الدخول والمزامنة</button><div id="cloudLoginMsg" role="status" style="color:#b91c1c"></div></form>`;
  document.body.append(box);
  box.querySelector('form').addEventListener('submit',async e=>{e.preventDefault();const btn=box.querySelector('#cloudLoginBtn'),msg=box.querySelector('#cloudLoginMsg');btn.disabled=true;msg.textContent='جارٍ تسجيل الدخول...';const {error}=await cloud.auth.signInWithPassword({email:box.querySelector('#cloudEmail').value.trim(),password:box.querySelector('#cloudPassword').value});if(error){msg.textContent='تعذر تسجيل الدخول: '+error.message;btn.disabled=false;return}box.remove();await afterLogin();});
}
async function afterLogin(){
  try{
    const {data:{user}}=await cloud.auth.getUser();
    const {data:admin,error:adminErr}=await cloud.from('admin_users').select('user_id,full_name').eq('user_id',user.id).maybeSingle();
    if(adminErr)throw adminErr;
    if(!admin){await cloud.auth.signOut();throw new Error('هذا الحساب غير مضاف كمدير في جدول admin_users. أضف UID حسابك إلى الجدول أولاً.');}
    const checks=await Promise.all(['products','raw_materials','sales_invoices','sales_items','purchase_invoices','purchase_items','expenses','debt_payments','production_batches','recipes','recipe_items','suppliers'].map(t=>cloud.from(t).select('id').limit(1)));
    for(const r of checks)if(r.error)throw r.error;
    const hasCloudData=checks.some(r=>(r.data||[]).length>0);
    if(!hasCloudData){
      const hasLocal=(state.products.length+state.rawMaterials.length+state.sales.length+state.purchases.length+state.expenses.length+state.payments.length+state.productions.length)>0;
      if(hasLocal){await save();toast('تم رفع البيانات المحلية الأولية إلى السحابة');}
    }
    await load();
    document.getElementById('cloudAuth')?.remove();
    let logout=document.getElementById('cloudLogout');if(!logout){logout=document.createElement('button');logout.id='cloudLogout';logout.textContent='خروج المدير';logout.style='margin:8px';document.querySelector('.topbar')?.append(logout);logout.onclick=async()=>{await cloud.auth.signOut();location.reload()};}
    $('net').textContent='● متصل بالسحابة';
    $('net').style.background='#dcfce7';$('net').style.color='#166534';
    if(!window._cafeteriaRealtime){
      window._cafeteriaRealtime=cloud.channel('cafeteria-live-sync').on('postgres_changes',{event:'*',schema:'public'},()=>{clearTimeout(window._cafeteriaReloadTimer);window._cafeteriaReloadTimer=setTimeout(()=>load().catch(e=>console.warn('Realtime refresh failed',e)),700);}).subscribe();
    }
    toast('تم الاتصال بقاعدة البيانات السحابية');
  }catch(e){cloudToastError('تعذر تحميل بيانات السحابة',e);showAuthScreen();}
}
async function initCloudApp(){
  try{await loadLocal();$('fromDate').value=today();$('toDate').value=today();}
  catch(e){console.warn('Local cache unavailable',e)}
  const {data:{session},error}=await cloud.auth.getSession();
  if(error){cloudToastError('تعذر فحص جلسة الدخول',error);showAuthScreen();return;}
  if(session)await afterLogin();else showAuthScreen();
}
window.addEventListener('online',async()=>{try{const {data:{session}}=await cloud.auth.getSession();if(session&&localStorage.getItem('cafeteria_cloud_sync_pending')){await save();toast('تمت مزامنة التغييرات المحفوظة دون إنترنت');}}catch(e){cloudToastError('تعذرت المزامنة بعد عودة الاتصال',e)}});
initCloudApp();

