// Orte in der Region mit ungefähren Koordinaten, für die Routenschätzung
const PLACES={'Forchheim':[49.7197,11.0581],'Eggolsheim':[49.7714,11.0581],'Hausen':[49.6903,11.0361],'Baiersdorf':[49.6581,11.0333],'Erlangen':[49.5897,11.0120],'Nürnberg':[49.4521,11.0767],'Fürth':[49.4775,10.9897],'Bamberg':[49.8917,10.8861],'Neunkirchen am Brand':[49.6119,11.1294],'Gräfenberg':[49.6447,11.2497],'Ebermannstadt':[49.7808,11.1844],'Kirchehrenbach':[49.7322,11.1444],'Pretzfeld':[49.7547,11.1742],'Heroldsbach':[49.6947,10.9983],'Hallerndorf':[49.7583,10.9806],'Buttenheim':[49.8028,11.0306],'Hirschaid':[49.8167,10.9833],'Effeltrich':[49.66,11.0936],'Poxdorf':[49.6639,11.0717],'Langensendelbach':[49.64,11.0722],'Bubenreuth':[49.6267,11.0183],'Möhrendorf':[49.6406,11.0028],'Höchstadt':[49.7064,10.8117],'Adelsdorf':[49.7094,10.8942],'Herzogenaurach':[49.5681,10.8819],'Hemhofen':[49.6856,10.9333],'Röttenbach':[49.6656,10.9258],'Eckental':[49.58,11.21],'Igensdorf':[49.6228,11.2319],'Wiesenthau':[49.7144,11.1283],'Leutenbach':[49.7103,11.1714],'Pinzberg':[49.6908,11.1036],'Dormitz':[49.5972,11.1183],'Uttenreuth':[49.5964,11.0722],'Strullendorf':[49.8456,10.9725],'Lauf':[49.5103,11.2772],'Schwabach':[49.3292,11.0208],'Bayreuth':[49.9456,11.5714]};
const TYPES={disco:'Feiern',cake:'Geburtstag',fire:'Silvester',food:'Essen',bowl:'Bowling, Sport',drink:'Trinken',car:'Ausflug'};
// Zutaten pro Person
const DISHES={raclette:[['Raclettekäse',200,'g'],['Kartoffeln',300,'g'],['Gemüse',150,'g'],['Schinken',60,'g'],['Gewürzgurken',50,'g'],['Baguette',.25,'Stück']],pizza:[['Pizzateig',250,'g'],['Tomatensoße',80,'g'],['Mozzarella',125,'g'],['Belag',100,'g']],burger:[['Burgerbrötchen',2,'Stück'],['Pattys',2,'Stück'],['Käsescheiben',2,'Stück'],['Salat und Tomaten',100,'g'],['Pommes',200,'g']],grill:[['Fleisch oder Grillkäse',300,'g'],['Salat',200,'g'],['Baguette',.25,'Stück'],['Soßen',50,'g']],fondue:[['Fleisch',250,'g'],['Gemüse',200,'g'],['Baguette',.5,'Stück'],['Soßen',60,'g']],taco:[['Tortillas',3,'Stück'],['Hack oder Bohnen',150,'g'],['Käse',50,'g'],['Salsa',60,'g'],['Salat',80,'g']],nudel:[['Nudeln',125,'g'],['Soße',150,'g'],['Parmesan',30,'g']]};
// Zutaten pro Glas
const COCKTAILS=[{id:'c1',name:'Moscow Mule',alc:true,ing:[['Wodka',5,'cl'],['Ginger Beer',15,'cl'],['Limetten',.5,'Stück']]},{id:'c2',name:'Wodka-O',alc:true,ing:[['Wodka',4,'cl'],['Orangensaft',16,'cl']]},{id:'c3',name:'Hugo',alc:true,ing:[['Sekt',15,'cl'],['Holunderblütensirup',2,'cl'],['Sprudel',3,'cl'],['Minze',4,'Blätter']]},{id:'c4',name:'Gin Tonic',alc:true,ing:[['Gin',4,'cl'],['Tonic',16,'cl'],['Limetten',.25,'Stück']]},{id:'c5',name:'Cuba Libre',alc:true,ing:[['Rum',5,'cl'],['Cola',12,'cl'],['Limetten',.5,'Stück']]},{id:'c6',name:'Mojito',alc:true,ing:[['Rum',5,'cl'],['Sprudel',8,'cl'],['Limetten',.5,'Stück'],['Minze',8,'Blätter'],['Rohrzucker',2,'TL']]},{id:'c7',name:'Ipanema',alc:false,ing:[['Ginger Ale',12,'cl'],['Maracujasaft',6,'cl'],['Limetten',.5,'Stück'],['Rohrzucker',2,'TL']]},{id:'c8',name:'Virgin Mule',alc:false,ing:[['Ginger Beer',15,'cl'],['Limetten',.5,'Stück'],['Gurkenscheiben',2,'Stück']]}];
const DRINKS={bier:['Bier','#FFA98A'],wein:['Wein und Sekt','#FF9CCB'],hart:['Schnaps und Likör','#A98BFF'],frei:['Alkoholfrei','#7CC4FF']};

const rad=x=>x*Math.PI/180;
const mins=(a,b)=>{const h=Math.sin(rad(b[0]-a[0])/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(rad(b[1]-a[1])/2)**2;return 12742*Math.asin(Math.sqrt(h))*1.3/55*60};
// kürzeste Reihenfolge der Stopps zwischen Start und Ziel (alle Varianten, höchstens 7 Orte)
function bestRoute(from,to,stops){
  let best=null;const go=(p,rest,t,path)=>{if(best&&t>=best.t)return;if(!rest.length){const T=t+mins(p,to);if(!best||T<best.t)best={t:T,path};return}
    rest.forEach((s,i)=>go(s.pos,rest.filter((_,j)=>j!==i),t+mins(p,s.pos)+2,[...path,s]))};
  go(from,stops.slice(0,7),0,[]);return best||{t:0,path:[]};
}
// wer schuldet wem wie viel, mit möglichst wenigen Überweisungen (in Cent)
function settle(receipts){
  const b={};receipts.forEach(r=>{const n=r.shares.length;if(!n)return;b[r.payer]=(b[r.payer]||0)+r.total;const base=Math.floor(r.total/n);let rest=r.total-base*n;[...r.shares].sort().forEach(w=>{b[w]=(b[w]||0)-base-(rest-->0?1:0)})});
  const plus=Object.entries(b).filter(x=>x[1]>0).sort((a,c)=>c[1]-a[1]),minus=Object.entries(b).filter(x=>x[1]<0).sort((a,c)=>a[1]-c[1]),out=[];
  while(plus.length&&minus.length){const m=Math.min(plus[0][1],-minus[0][1]);out.push({from:minus[0][0],to:plus[0][0],c:m});plus[0][1]-=m;minus[0][1]+=m;if(!plus[0][1])plus.shift();if(!minus[0][1])minus.shift()}
  return out;
}
