import {useEffect,useState} from 'react';
import {MapPin,Plus,Trash2} from 'lucide-react';
import {venues,localDate,slotTime} from '../booking';
import {TIME_SLOTS,PACKAGE_MODES} from '../data/venueData';
import {api} from '../api';

// Reconnect only failed reads. A focus change must never replace an edited draft.
export function useVenueData(path){
  const [data,set]=useState(null);
  const [error,fail]=useState('');
  const [revision,retry]=useState(0);
  useEffect(()=>{
    let active=true;
    let running=false;
    let timer;
    function reconnect(){
      clearTimeout(timer);
      window.removeEventListener('online',load);
      window.removeEventListener('focus',load);
    }
    async function load(){
      if(!active||running)return;
      running=true;
      reconnect();
      fail('');
      try{
        const result=await api(path);
        if(active)set(result);
      }catch(e){
        if(!active)return;
        fail(e.message);
        if(!e.status||e.status>=500){
          window.addEventListener('online',load);
          window.addEventListener('focus',load);
          timer=setTimeout(load,30000);
        }
      }finally{running=false}
    }
    set(null);
    load();
    return ()=>{active=false;reconnect()};
  },[path,revision]);
  return [data,set,error,()=>retry(n=>n+1)];
}

function WalkIns({venue}){
  const [date,day]=useState(localDate);
  const [slots,,loadError,refresh]=useVenueData('blocks?venue='+venue+'&date='+date);
  const [error,fail]=useState('');
  const [busy,wait]=useState(false);
  async function toggle(slot,blocked){
    wait(true);fail('');
    try{await api('blocks','PUT',{venue,date,slot,blocked})}
    catch(e){fail(e.message)}
    finally{refresh();wait(false)}
  }
  return <section className="panel">
    <h2>Walk-ins · {venues[venue].name}</h2>
    <p>Block a time to take it off the website. Select a walk-in again to release it. Times are in Bengaluru.</p>
    <div className="tools"><input aria-label="Block date" type="date" value={date} min={localDate()} disabled={busy} onChange={e=>{if(e.target.value){fail('');day(e.target.value)}}}/>
    <button disabled={busy} onClick={()=>{fail('');refresh()}}>Refresh slots</button></div>
    {error && <p role="alert">{error}</p>}
    {loadError && <p role="alert">{loadError}</p>}
    <div className="slot-grid">{slots && TIME_SLOTS.map(({time})=>{
      const manual=slots.blocks.includes(time);
      const locked=slots.unavailable.includes(time);
      const past=slotTime(date,time)<=Date.now();
      return <button key={time} aria-pressed={manual} disabled={busy||(!manual&&(locked||past))} onClick={()=>toggle(time,!manual)}>
        {time}<small>{manual?'Walk-in · release':past?'Passed':locked?'Booked or held':'Block slot'}</small>
      </button>
    })}</div>
  </section>
}

function Announcements({posts,change,remove}){
  const edit=(i,values)=>change(posts.map((p,j)=>j===i?{...p,...values}:p));
  return <>
    <h2>Offers & events</h2>
    <p>Active announcements appear on entry during the dates below, including the last day (IST). Discounts apply to the whole order including extra ammo, rounded to the nearest rupee.</p>
    {posts.map((p,i)=>{
      const field=(name,label,props={})=><label>{label}<input required value={p[name]} {...props} onChange={e=>edit(i,{[name]:name==='percent'?Number(e.target.value):name==='code'?e.target.value.toUpperCase():e.target.value})}/></label>;
      return <div className="campaign" key={i}>
        <div className="desk-grid">
          <label>Type<select value={p.kind} onChange={e=>edit(i,{kind:e.target.value})}>{['Offer','Tournament','Event'].map(k=><option key={k}>{k}</option>)}</select></label>
          {field('title','Headline',{maxLength:75,placeholder:'Sunday tournament'})}
          {field('text','Details',{maxLength:350,required:false,placeholder:'Event date, time and how to join'})}
          {field('start','Display from',{type:'date'})}
          {field('end','Through',{type:'date',min:p.start})}
          {p.kind==='Offer'&&<>{field('code','Coupon code',{pattern:'[A-Z0-9_\\-]{3,24}',placeholder:'SQUAD5'})}{field('percent','Discount %',{type:'number',min:1,max:99})}</>}
        </div>
        <div className="tools"><button type="button" aria-pressed={p.active} onClick={()=>edit(i,{active:!p.active})}>{p.active?'Active':'Paused'}</button>
        <button type="button" onClick={()=>remove(i)}><Trash2 size={15}/>Remove</button></div>
      </div>
    })}
    <button type="button" disabled={posts.length>=16} onClick={()=>change([...posts,{kind:'Offer',title:'',text:'',start:localDate(),end:localDate(),active:true,code:'',percent:5}])}><Plus size={16}/>Add announcement</button>
  </>
}

function Editor({venue,offers}){
  const [draft,set,loadError,retry]=useVenueData('settings?venue='+venue);
  const [error,fail]=useState('');
  const [busy,wait]=useState(false);
  const [saved,done]=useState(false);
  if(!draft)return <section className="panel">
    {loadError?<><p role="alert">{loadError}</p><button className="bright" onClick={retry}>Retry loading {venues[venue].name}</button></>:<p role="status">Loading {venues[venue].name}…</p>}
  </section>;
  const {settings:s,rates}=draft;
  const update=patch=>{fail('');done(false);set({...draft,...patch})};
  const change=patch=>update({settings:{...s,...patch}});
  async function persist(next){
    wait(true);fail('');
    done(false);
    try{
      set(await api('prices?venue='+venue,'PUT',next));
      done(true);
    }catch(e){fail(e.message)}
    finally{wait(false)}
  }
  function save(e){
    e.preventDefault();
    persist(draft);
  }
  function remove(i){
    const next={...draft,settings:{...s,posts:s.posts.filter((_,j)=>j!==i)}};
    set(next);
    // A removal is published immediately, so leaving the tab cannot restore it.
    persist(next);
  }
  const amount={type:'number',min:1,max:100000,required:true};
  return <form className="panel" onSubmit={save}><fieldset disabled={busy} onChange={()=>done(false)}>
    {offers?<Announcements posts={s.posts} change={posts=>change({posts})} remove={remove}/>:<>
      <h2>{venues[venue].name} · Venue & pricing</h2>
      <p>{venues[venue].description}. Review all packages and rates before opening. Enter an optional sale price below the original price. Clear it to end the sale. Existing bookings keep their original quotes.</p>
      <label className="publish"><input type="checkbox" checked={s.open} onChange={e=>change({open:e.target.checked})}/>Accept online bookings</label>
      <div className="desk-grid">
        {['address','map','hours'].map((field,i)=><label key={field}>{['Street address','Google Maps link','Daily opening hours'][i]}
          <input required={s.open} type={i===1?'url':'text'} maxLength={[240,600,60][i]} value={s[field]} onChange={e=>change({[field]:e.target.value})}/>
        </label>)}
      </div>
      <h2>Daily start times</h2>
      <p>Select the times that fit your opening hours. Use Walk-ins for changes on a single date.</p>
      <div className="tools">{TIME_SLOTS.map(({time})=><button type="button" key={time} aria-pressed={s.times.includes(time)}
        onClick={()=>change({times:s.times.includes(time)?s.times.filter(t=>t!==time):[...s.times,time]})}>{time}</button>)}</div>
      {!s.times.length&&<p role="alert">Choose at least one start time.</p>}
      {Object.entries(s.packages).map(([id,pkg])=><div className="desk-grid campaign" key={id}>
        {['name','pellets',venue==='ec'?'rounds':'duration'].map((key,i)=><label key={key}>{['Package name','Paintballs',venue==='ec'?'Rounds':'Duration'][i]}
          <input required {...(i===1||key==='rounds'?{...amount,max:i===1?5000:100}:{maxLength:i===0?24:45})} value={pkg[key]} onChange={e=>change({packages:{...s.packages,[id]:{...pkg,[key]:i===1||key==='rounds'?Number(e.target.value):e.target.value}}})}/>
        </label>)}
        {PACKAGE_MODES.map(m=><div key={m.id} className="grid gap-2">
          <label>{m.label} original ₹ / player
            <input {...amount} value={rates[id][m.id]} onChange={e=>update({rates:{...rates,[id]:{...rates[id],[m.id]:Number(e.target.value)}}})}/>
          </label>
          <label>{m.label} sale ₹ / player
            <input type="number" min={1} max={rates[id][m.id]-1} placeholder="No sale" value={rates[id].sale?.[m.id]??''}
              onChange={e=>update({rates:{...rates,[id]:{...rates[id],sale:{...rates[id].sale,[m.id]:e.target.value===''?null:Number(e.target.value)}}}})}/>
          </label>
        </div>)}
      </div>)}
      <label>Extra 50-paintball pod ₹<input {...amount} value={rates.ammo} onChange={e=>update({rates:{...rates,ammo:Number(e.target.value)}})}/></label>
    </>}
    {error&&<p role="alert">{error}</p>}
    <div className="tools"><button className="bright">{busy?'Saving…':offers?'Save announcements':'Save venue & prices'}</button>
    {saved&&<span role="status">Saved for {venues[venue].name}</span>}</div>
  </fieldset></form>
}

export default function ArenaDesk({tab}){
  const [venue,choose]=useState('rr');
  return <>
    <div className="tools">{Object.entries(venues).map(([id,v])=><button key={id} aria-pressed={venue===id} onClick={()=>choose(id)}><MapPin size={16}/>{v.name}</button>)}</div>
    {tab==='Walk-ins'?<WalkIns key={venue} venue={venue}/>:<Editor key={venue+tab} venue={venue} offers={tab==='Offers & events'}/>}
  </>
}
