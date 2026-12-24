// A small timber-framed village. Local Y is up, and each doorstep faces +Z.
export function makeBuilding(T, kind) {
  const root = new T.Group(), materials = new Map(), geometries = new Map()
  const pi = Math.PI, tau = pi*2, {sin, cos, max, min, sqrt} = Math
  const beam=0x80412a, timber=0xad6034, oak=0xca8043, light=0xf1af61,
    cream=0xffebbc, chalk=0xfff6d9, wall=0xffdda2, rock=0xc19370,
    shade=0x573125, gold=0xffb632, glass=0xffdf68, moss=0x638d30,
    leaf=0x96bc39, lime=0xb6d949, red=0xe73f38, berry=0xff5543,
    wine=0xac2e32, pink=0xff85a5, pink2=0xff5075, teal=0x207477,
    teal2=0x389a92, navy=0x23575b, rope=0xffd188
  function cached(k,fn) {
    if (!geometries.has(k)) geometries.set(k,fn())
    return geometries.get(k)
  }
  function group(p,x=0,y=0,z=0,a=0){
    const g=new T.Group()
    g.position.set(x,y,z); g.rotation.y=a; p.add(g); return g
  }
  function part(p,geo,c,x,y,z) {
    if(!materials.has(c)){
      const mat=new T.MeshStandardMaterial({color:c,roughness:.83,metalness:0})
      if(c===glass) {mat.emissive.set(0xffb634); mat.emissiveIntensity=.54}
      materials.set(c,mat)
    }
    const m=new T.Mesh(geo,materials.get(c)); m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true; p.add(m); return m
  }
  function ball(p,c,x,y,z,a,b=a,d=a,n=10) {
    const s=part(p,cached('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.6))),c,x,y,z)
    s.scale.set(a,b,d); return s
  }
  function box(p,c,x,y,z,w,h,d,r=.025) {
    r=min(w*.46,h*.46,d*.46,r)
    const geo=cached('b'+[w,h,d,r],()=>{
      if(!r) return new T.BoxGeometry(w,h,d)
      // Rounded corners with shared normals along the six bevel seams.
      const g=new T.BoxGeometry(1,1,1,3,3,3), {position,normal}=g.attributes
      const v=new T.Vector3(), q=new T.Vector3(), size=[w,h,d]
      for(let i=0;i<position.count;i++){
        v.fromBufferAttribute(position,i)
        for(let j=0;j<3;j++){
          const t=v.getComponent(j)
          q.setComponent(j,Math.sign(t)*(size[j]*.5-r))
          v.setComponent(j,Math.abs(t)>.4?Math.sign(t):0)
        }
        v.normalize(); q.addScaledVector(v,r)
        position.setXYZ(i,q.x,q.y,q.z); normal.setXYZ(i,v.x,v.y,v.z)
      }
      return g
    })
    return part(p,geo,c,x,y,z)
  }
  function cyl(p,c,x,y,z,top,bot,h,n=20){
    return part(p,cached('c'+[top,bot,h,n],()=>new T.CylinderGeometry(top,bot,h,n)),c,x,y,z)
  }
  function disk(p,c,x,y,z,r,d,n=24){
    const m=cyl(p,c,x,y,z,r,r,d,n); m.rotation.x=pi/2; return m
  }
  function ring(p,c,x,y,z,r,t,n=28){
    return part(p,cached('r'+[r,t,n],()=>new T.TorusGeometry(r,t,6,n)),c,x,y,z)
  }
  function stick(p,c,a,b,r,k=r,n=8){
    const u=new T.Vector3(...a), v=new T.Vector3(...b), vec=v.clone().sub(u)
    const m=cyl(p,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,k,r,vec.length(),n)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize())
    return m
  }
  function curve(p,c,pts,r,n=16){
    const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)))
    return part(p,new T.TubeGeometry(path,n,r,6,false),c,0,0,0)
  }
  function profile(p,c,x,z,coords,sz=1,n=48) {
    const g=new T.LatheGeometry(coords.map(([a,b])=>new T.Vector2(a,b)),n)
    const m=part(p,g,c,x,0,z); m.scale.z=sz; return m
  }
  function face(p,rx,rz,a,h,z=0) {
    return group(p,sin(a)*rx,h,cos(a)*rz+z,Math.atan2(rz*sin(a),rx*cos(a)))
  }
  function solid(p,c,s,x,y,z,d,b=.018) {
    return part(p,new T.ExtrudeGeometry(s,{depth:d,curveSegments:16,bevelSegments:2,
      bevelSize:b,bevelThickness:b,bevelEnabled:!!b}),c,x,y,z)
  }
  function arch(p,c,x,y,z,w,h,d,b=.018){
    const s=new T.Shape(), r=w*.5
    s.moveTo(-r,0); s.lineTo(r,0); s.lineTo(r,h-r); s.absarc(0,h-r,r,0,pi,false); s.closePath()
    return solid(p,c,s,x,y,z,d,b)
  }
  function flower(p,x,y,z,r,c,a=0) {
    const g=group(p,x,y,z,a); g.rotation.x=-.65
    for(let i=0;i<5;i++){
      const t=tau*i/5
      ball(g,c,r*.57*sin(t),r*.57*cos(t),0,r*.43,r*.49,r*.33,7).rotation.z=-t
    }
    ball(g,gold,0,0,.29*r,.39*r,.39*r,.29*r,7)
  }
  function foliage(p,x,y,z,w,num=7) {
    for(let i=0;i<num;i++){
      const t=i/(num-1), a=x+w*(t-.5), b=y+.035*sin(i*5), f=z+cos(i*4)*.042
      ball(p,[moss,leaf,lime][i%3],a,b,f,.145,.16,.125,8).rotation.z=sin(i*4)
      flower(p,a,b+.093+sin(i*3)*.052,f+.09,.097,[pink,chalk,pink2,gold,chalk][i%5],.43*sin(i*2))
    }
  }
  function planter(p,x,y,z,w){
    box(p,timber,x,y,z,w,.2,.34,.04); box(p,light,x,y+.09,z,w+.066,.063,.38)
    for(const a of [-1,1]) box(p,beam,x+a*w*.34,y-.049,z,.055,.31,.38)
    foliage(p,x,y+.19,z,w-.12,Math.round(w*6))
  }
  function roundWindow(p,r,deep=.18) {
    disk(p,beam,0,0,-.05,r*1.16,deep)
    disk(p,glass,0,0,deep/2,r,.052)
    ring(p,oak,0,0,deep/2+.038,r,r*.115)
    ring(p,cream,0,0,deep/2+.016,r*1.14,r*.055)
    for(let i=0;i<2;i++) box(p,timber,0,0,deep/2+.05,r*.17,r*2,.073,.02).rotation.z=i*pi/2
    ball(p,chalk,-.36*r,.42*r,deep/2+.039,.095*r,.155*r,.019,8)
  }
  function door(p,w=1,h=1.5){
    arch(p,wall,0,0,-.22,w+.36,h+.16,.21,.047)
    arch(p,beam,0,0,-.075,w+.16,h+.09,.13,.04)
    arch(p,shade,0,0,.055,w,h,.025)
    const r=w/2
    for(let i=-3;i<=3;i++){
      const x=i*w/7,y=h-r+sqrt(max(0,r*r-x*x))-.046
      box(p,i%2?oak:timber,x,y*.5,.099,w/7-.008,y,.066,.019)
    }
    for(const y of [.27,.82]) {
      box(p,beam,-r*.7,y,.16,w*.34,.063,.066)
      ball(p,gold,-r*.46,y,.2,.028)
    }
    const g=group(p,0,h-.34,.125); roundWindow(g,.15,.075)
    disk(p,shade,.28*w,.61,.164,.092,.058)
    ball(p,gold,.28*w,.61,.222,.074)
    for(let i=0;i<3;i++){
      const m=cyl(p,[rock,0xdbab77,0xf9cb91][i],0,.048+i*.082,.17,.84-i*.096,.87-i*.096,.108,24)
      m.scale.z=.66
    }
  }
  function lamp(p,x,y,z){
    stick(p,beam,[x,y+.38,z-.15],[x,y+.38,z+.18],.036)
    cyl(p,beam,x,y+.29,z+.14,.023,.024,.2,8)
    cyl(p,glass,x,y,z+.14,.125,.092,.28,8)
    cyl(p,timber,x,y+.17,z+.14,.046,.17,.115,8)
    cyl(p,beam,x,y-.14,z+.14,.125,.078,.064,8)
    ball(p,gold,x,y-.19,z+.14,.049)
  }
  function foundation(p,r,sz,z,n=20){
    cyl(p,rock,0,.161,z,r,r+.06,.293,44).scale.z=sz
    for(let i=0;i<n;i++){
      const a=tau*i/n, g=face(p,r,r*sz,a,.15,z)
      box(g,[0xc89970,0xd8a978,0xeabb89][i%3],0,0,0,tau*r/n*sqrt(cos(a)**2+(sz*sin(a))**2)-.012,.313,.17,.047)
    }
  }
  function shingles(p,rx,rz,y,n,halfHeight,tilt,cols,phase=0,z=0){
    for(let i=0;i<n;i++){
      const t=tau*(i+phase)/n, g=face(p,rx,rz,t,y,z)
      const w=rx*pi/n*sqrt(cos(t)**2+(rz*sin(t))**2)
      const m=ball(g,cols[(i*7+Math.floor(i/3))%cols.length],0,0,0,w*1.2,halfHeight,.104,12)
      m.rotation.x=-tilt
    }
  }
  function strawberry(){
    const z=-.24
    cyl(root,wall,0,1.305,z,1.91,1.82,2.49,56).scale.z=.794
    foundation(root,1.835,.794,z,22)
    for(const [h,r,d,c] of [[.357,1.889,.09,timber],[1.844,1.948,.122,oak],[2.35,1.98,.15,beam],[2.45,2.03,.08,light]]) {
      cyl(root,c,0,h,z,r,r,d,56).scale.z=.797
    }
    for(const a of [-2.4,-1.45,-.408,.408,1.45,2.4,pi]){
      const g=face(root,1.878,1.484,a,1.35,z)
      box(g,timber,0,0,0,.133,2.13,.136)
      for(const s of [-1,1]) stick(g,oak,[0,.57,.015],[.35*s,.95,0],.049)
    }
    for(const a of [-.88,.88,-2.05,2.05,pi]){
      const g=face(root,1.855,1.475,a,1.102,z)
      roundWindow(g,.417,.18); planter(g,0,-.495,.147,1.07)
      if(Math.abs(a)<1.5) lamp(g,-Math.sign(a)*.56,.145,.014)
    }
    const front=group(root,0,.045,1.294); door(front,1.06,1.626)
    // The lower lip of the roof is scalloped, with a second overhanging tier.
    profile(root,beam,0,z,[[0,2.335],[2.12,2.335],[2.165,2.4],[2.15,2.51],[0,2.52]],.8)
    profile(root,red,0,z,[[0,2.414],[2.13,2.402],[2.19,2.54],[2.125,2.84],[1.998,3.12],[1.77,3.44],
       [1.473,3.73],[1.109,3.972],[.71,4.118],[.32,4.213],[0,4.22]],.8)
    shingles(root,2.117,1.691,2.756,26,.465,.28,[red,berry,0xf54a3b],0,z)
    shingles(root,1.887,1.51,3.218,24,.464,.619,[berry,0xf5433e,0xfb4c42],.5,z)
    shingles(root,1.46,1.166,3.698,20,.456,.918,[berry,0xf5473b,0xf9463c],0,z)
    for(const [h,rx,n,d,phase] of [[2.683,2.238,18,.24,0],[3.196,2.026,16,.635,.5],[3.689,1.56,14,.949,0],[3.985,1.084,11,1.19,.5]]){
      for(let i=0;i<n;i++){
        const a=tau*(i+phase)/n
        if(cos(a)>.89&&h<3.58) continue
        const g=face(root,rx,.8*rx,a,h,z); g.rotation.order='YXZ'; g.rotation.x=-d
        ball(g,wine,0,-.02,.012,.077,.129,.043,8)
        ball(g,0xffdf81,0,0,.038,.055,.104,.04,9)
      }
    }
    // Open green calyx with the central rib and a curved stem.
    for(let i=0;i<9;i++){
      const g=group(root,0,4.177,z,tau*i/9+.15)
      g.rotation.order='YXZ'; g.rotation.x=i%2?.365:.264
      const L=.65+cos(i*5)*.103
      ball(g,moss,0,.031,L*.945,.338,.082,L*1.05,14)
      ball(g,i%2?leaf:lime,0,.089,L*.945,.328,.073,L*1.03,14)
      stick(g,i%2?lime:leaf,[0,.17,.17],[0,.121,L*1.85],.034,.012)
    }
    curve(root,moss,[[0,4.181,z],[-.075,4.391,z],[.115,4.605,z-.075]],.117)
    ball(root,leaf,.116,4.605,z-.075,.116)
    const d=group(root,0,2.845,1.464)
    disk(d,cream,0,0,-.205,.643,.804,32)
    ring(d,beam,0,0,.197,.57,.085,32)
    roundWindow(group(d,0,0,.199),.43,.102)
    curve(d,wine,[[-.712,0,.163],[-.574,.433,.163],[0,.714,.163],[.574,.433,.163],[.712,0,.163]],.105)
    curve(d,berry,[[-.692,.055,.184],[-.555,.473,.184],[0,.738,.184],[.555,.473,.184],[.692,.055,.184]],.088)
    planter(d,0,-.504,.232,1.276)
    const chimney=group(root,-1.52,0,-.43,.23)
    box(chimney,rock,0,3.6,0,.51,1.352,.5,.064)
    for(let i=0;i<4;i++) {
      box(chimney,i%2?0xe49c73:0xfcc48c,(i%2-.5)*.151,3.527+.177*i,.248,.28,.121,.038)
      box(chimney,i%2?0xfcc48c:0xe49c73,-.249,3.571+.177*i,(i%2-.5)*.137,.039,.118,.28)
    }
    box(chimney,timber,0,4.257,0,.628,.192,.62,.046)
    box(chimney,light,0,4.332,0,.654,.085,.64)
    box(chimney,shade,0,4.38,0,.421,.014,.402,.004)
    for(const side of [-1,1]) {
      const g=group(root,side*1.83,0,.572,.38*side)
      for(let i=0;i<5;i++){
        const x=.22*(i-2), y=.24+.07*cos(i*7)
        ball(g,[leaf,moss,leaf,lime,moss][i],x,y,.013,.268,y,.27)
        flower(g,x,y*1.83,.092,.142,i%2?pink:chalk)
      }
    }
    const post=group(root,-1.467,0,1.495,-.36)
    box(post,oak,0,.416,0,.139,.834,.137)
    box(post,timber,0,.797,0,.659,.109,.492)
    arch(post,red,0,.854,-.202,.51,.455,.431,.033)
    arch(post,wine,0,.877,.23,.425,.401,.025,.014)
    box(post,shade,0,1.112,.278,.305,.075,.038)
    box(post,cream,.025,1.093,.316,.207,.124,.047).rotation.z=-.17
    stick(post,timber,[.294,1,.022],[.294,1.427,.022],.035)
    box(post,gold,.294,1.402,.11,.046,.173,.213)
  }
  function sack(p,x,z,s=1,wheat=false) {
    const g=group(p,x,0,z)
    g.scale.setScalar(s)
    ball(g,0xf8cf90,0,.296,0,.305,.355,.26,14)
    cyl(g,cream,0,.577,0,.178,.107,.197,12)
    ring(g,timber,0,.535,0,.132,.029,16).rotation.x=pi/2
    if(wheat) {
      for(let i=0;i<9;i++) {
        const a=tau*i/9, x=.306*sin(a), z=.259*cos(a), y=1.146+cos(i*3.143)*.17
        stick(g,gold,[.11*sin(a),.61,.11*cos(a)],[x,y,z],.016,.022)
        const h=group(g,x,y,z,a);h.rotation.order='YXZ';h.rotation.x=.421
        for(let k=0;k<4;k++){
          ball(h,k%2?0xffc03e:0xffdb74,(k%2-.5)*.063,.06*k,0,.05,.09,.051,7).rotation.z=k%2?-.49:.49
        }
      }
    } else {
      ring(g,oak,0,.641,0,.165,.028,14).rotation.x=pi/2
      ball(g,chalk,0,.663,0,.172,.071,.16)
    }
  }
  function bread(p,x,y,z,s=1,a=0){
    const g=group(p,x,y,z,a);g.scale.setScalar(s)
    ball(g,0xe7882d,0,0,0,.256,.134,.146,12)
    for(let i=-1;i<=1;i++){
      const m=ball(g,0xffd679,i*.104,i===0?.115:.095,.034,.032,.025,.084,8)
      m.rotation.order='YXZ';m.rotation.y=-.44;m.rotation.x=.22
    }
  }
  function windmill() {
    const z=-.32
    cyl(root,cream,0,1.512,z,1.333,1.573,2.971,48).scale.z=.919
    foundation(root,1.575,.927,z,20)
    for(const [y,r,h,c] of [[.345,1.617,.086,timber],[1.984,1.535,.14,beam],
       [2.052,1.558,.053,light],[2.865,1.479,.179,beam],[2.968,1.596,.114,oak]]) {
      cyl(root,c,0,y,z,r,r,h,48).scale.z=.92
    }
    for(let i=0;i<8;i++){
      const a=tau*(i+.5)/8,g=group(root,0,0,z,a)
      const r=1/sqrt(sin(a)**2+(cos(a)/.92)**2)
      stick(g,timber,[0,.32,1.559*r],[0,2.932,1.364*r],.078,.068,8)
      for(const side of [-1,1]) stick(g,oak,[0,1.57,1.46*r],[.36*side,1.95,1.431*r],.05)
      if(i%2===0 || i===7) {
        const win=face(root,1.393,1.393*.925,a-.379,2.435,z)
        roundWindow(win,.261,.133)
      }
    }
    for(const a of [-1.45,1.49,pi]){
      const g=face(root,1.483,1.38,a,1.15,z)
      roundWindow(g,.334); planter(g,0,-.443,.106,.867)
    }
    const entry=face(root,1.544,1.394,-.485,.047,z);door(entry,.839,1.55)
    lamp(entry,-.638,1.295,-.091)
    profile(root,navy,0,z,[[0,2.96],[1.682,2.96],[1.73,3.04],[1.68,3.19],
      [1.448,3.638],[1.107,4.027],[.701,4.327],[.291,4.536],[0,4.609]],.93)
    const colors=[0x28847f,teal,teal2,0x438e88]
    shingles(root,1.647,1.526,3.215,23,.346,.446,colors,0,z)
    shingles(root,1.415,1.32,3.621,20,.346,.664,colors,.5,z)
    shingles(root,1.112,1.04,3.978,17,.359,.887,colors,0,z)
    shingles(root,.728,.673,4.269,13,.358,1.043,colors,.5,z)
    cyl(root,navy,0,4.542,z,.092,.54,.302,28)
    ring(root,light,0,4.673,z,.107,.034).rotation.x=pi/2
    cyl(root,beam,0,4.863,z,.033,.077,.389,12)
    ball(root,gold,0,5.074,z,.116)
    const flag=new T.Shape()
    flag.moveTo(.04,.01);flag.lineTo(.612,.142);flag.lineTo(.04,.297);flag.closePath()
    solid(root,berry,flag,.014,4.689,z,.06,.01)
    // Bread display set into the curved ground-floor wall.
    const shop=face(root,1.545,1.417,.508,0,z)
    arch(shop,beam,0,.421,-.139,1.373,1.327,.198)
    arch(shop,shade,0,.48,.051,1.206,1.207,.037)
    box(shop,oak,0,.535,.164,1.451,.375,.539,.044)
    box(shop,light,0,.735,.192,1.524,.084,.622)
    box(shop,oak,0,1.034,.196,1.344,.055,.452)
    for(let i=0;i<3;i++){
      bread(shop,(i-1)*.469,.894,.335,.912,(i-1)*.28)
      bread(shop,(i-1)*.397,1.163,.216,.788,(1-i)*.242)
    }
    for(let i=-3;i<=3;i++){
      const c=i%2?chalk:wall
      box(shop,c,i*.229,1.672,.182,.235,.117,.598,.036).rotation.x=.289
      ball(shop,c,i*.229,1.567,.473,.122,.139,.076,10)
    }
    sack(root,1.479,.873,.944,true);sack(root,1.003,1.335,.86)
    sack(root,-1.388,.726,.797)
    // Axle and four broad canvas sails. Keep the rotor separate when batching.
    disk(root,beam,0,3.394,1.235,.194,.929)
    disk(root,oak,0,3.394,1.524,.303,.15)
    const rotor=group(root,0,3.394,1.689)
    root.userData.rotor=rotor
    for(let i=0;i<4;i++){
      const arm=group(rotor); arm.rotation.z=i*pi*.5
      const s=new T.Shape()
      s.moveTo(-.082,.455);s.lineTo(.091,.455)
      s.quadraticCurveTo(.131,1.247,.348,2.055)
      s.quadraticCurveTo(-.014,2.101,-.359,2.055)
      s.quadraticCurveTo(-.189,1.344,-.082,.455);s.closePath()
      solid(arm,chalk,s,0,0,-.05,.063,.015)
      stick(arm,timber,[0,0,.05],[0,2.114,.05],.074,.036)
      for(const a of [-1,1]) {
        stick(arm,oak,[a*.068,.371,.043],[a*.354,2.102,.043],.039,.036)
        stick(arm,light,[a*.103,.46,.06],[a*.351,2.049,.06],.016)
      }
      for(let k=0;k<4;k++){
        const w=.093+k*.092
        stick(arm,k==3?timber:light,[-w,.453+k*.54,.066],[w,.453+k*.54,.066],k===3?.043:.016)
      }
      ball(arm,gold,0,2.071,.093,.051)
    }
    disk(rotor,beam,0,0,.094,.287,.241)
    ring(rotor,light,0,0,.216,.231,.042)
    disk(rotor,oak,0,0,.232,.15,.064)
    ball(rotor,gold,0,0,.28,.097)
  }
  function crate(p,x,y,z,c,s=1,vegetable=false) {
    const g=group(p,x,y,z)
    g.scale.setScalar(s)
    box(g,timber,0,.024,0,.848,.088,.618)
    for(const a of [-1,1]){
      for(const b of [-1,1]) box(g,light,.377*a,.168,.261*b,.075,.351,.074,.014)
      for(let i=0;i<2;i++){
        box(g,i?oak:timber,0,.107+i*.149,a*.283,.83,.134,.043,.012)
        box(g,i?oak:timber,.405*a,.107+i*.149,0,.043,.134,.601,.012)
      }
    }
    for(let i=-1;i<=1;i++)for(let j=0;j<2;j++){
      const x=i*.239,z=(j-.5)*.243,y=.31+.024*sin(i+j)
      if(vegetable){
        ball(g,moss,x,y,z,.145,.134,.145,8)
        for(const a of [-1,1])ball(g,a<0?leaf:lime,x+a*.062,y+.048,z,.08,.125,.134,8).rotation.z=-a*.357
      } else {
        ball(g,c,x,y,z,.126,.125,.124,9)
        ball(g,moss,x+.032,y+.122,z,.062,.026,.039,7).rotation.z=.34
        ball(g,chalk,x-.047,y+.075,z+.072,.021,.028,.014,6)
      }
    }
  }
  function market() {
    const stripe=[0xff8051,chalk]
    box(root,beam,0,.116,0,3.022,.214,1.677,.049)
    for(let i=0;i<12;i++)box(root,i%2?light:oak,(i-5.5)*.252,.241,0,.242,.111,1.74)
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const x=s*1.349,z=t*.65
        box(root,timber,x,1.102,z,.151,2.153,.149,.025)
        box(root,light,x,.269,z,.213,.383,.209)
        box(root,beam,x,1.936,z,.18,.109,.185)
        stick(root,oak,[x,1.682,z],[s*.948,2.086,z],.052)
      }
      box(root,oak,s*1.347,2.082,-.049,.136,.116,1.956)
      box(root,timber,s*1.347,2.306,-.275,.119,.617,.127)
      stick(root,beam,[s*1.347,2.612,-.275],[s*1.347,2.038,.97],.061)
      stick(root,beam,[s*1.347,2.612,-.275],[s*1.347,2.01,-1.076],.061)
      box(root,oak,0,2.072,s*.838,2.984,.129,.118)
    }
    for(let i=0;i<11;i++){
      const x=(i-5)*.296,c=stripe[i%2]
      // A peaked canvas top and matching scalloped valance.
      box(root,c,x,2.341,.364,.302,.124,1.473,.038).rotation.x=.421
      box(root,c,x,2.335,-.683,.302,.116,1.062,.032).rotation.x=-.607
      box(root,c,x,1.989,1.014,.3,.195,.121,.029)
      ball(root,c,x,1.913,1.014,.149,.135,.066,12)
    }
    box(root,timber,0,2.658,-.275,3.42,.115,.157,.045)
    for(const x of [-1.684,1.684])ball(root,light,x,2.653,-.275,.094)
    box(root,beam,0,.536,.491,2.831,.703,.664)
    for(let i=0;i<12;i++){
      box(root,i%2?oak:light,(i-5.5)*.235,.559,.841,.228,.702,.082,.015)
    }
    box(root,timber,0,.257,.858,2.911,.118,.126)
    box(root,light,0,.924,.499,2.994,.12,.907,.031)
    crate(root,-.929,.979,.53,berry)
    crate(root,0,.979,.53,gold)
    crate(root,.929,.979,.53,moss,1,true)
    box(root,oak,0,1.135,-.557,2.689,.098,.389)
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.403, h=.219+(i%2)*.104
      cyl(root,[red,0xffb136,teal2][i%3],x,1.196+h/2,-.57,.13,.139,h,12)
      cyl(root,chalk,x,1.201+h,-.57,.098,.15,.092,12)
      cyl(root,timber,x,1.263+h,-.57,.103,.101,.04,10)
      ball(root,wall,x,1.194+h*.51,-.44,.078,.066,.018,8)
    }
    lamp(root,-1.498,1.457,.644)
    const pot=group(root,1.456,0,.748)
    cyl(pot,0xcb6542,0,.228,0,.242,.165,.44,14)
    cyl(pot,0xf28b51,0,.434,0,.273,.267,.124,14)
    foliage(pot,0,.555,0,.353,4)
    crate(group(root,-1.258,0,1.11,-.304),0,0,0,gold,.766)
  }
  function dock() {
    for(const x of [-.787,.787])box(root,beam,x,.077,0,.155,.18,2.212)
    for(let i=0;i<8;i++) {
      const z=(i-3.5)*.271
      const board=box(root,[oak,0xd79050,light,0xe7a257][i%4],.018*sin(i),.197,z,2.105+.039*cos(i*3),.143,.261,.027)
      board.rotation.y=sin(5*i)*.013
      for(const x of [-.796,.796])cyl(root,shade,x,.273,z,.024,.025,.021,8)
      if(i%2)box(root,timber,.228*sin(i*4),.27,z-.05,.563,.009,.014,0).rotation.y=.024
    }
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        const x=s*1.035,z=t*.869
        cyl(root,timber,x,.251,z,.152,.192,.951,12)
        cyl(root,light,x,.726,z,.146,.149,.025,12)
        ring(root,oak,x,.741,z,.097,.009,12).rotation.x=pi/2
        for(let i=0;i<3;i++)ring(root,i===1?0xe1a65a:rope,x,.494+.047*i,z,.165,.026,14).rotation.x=pi/2
      }
      curve(root,rope,[[s*1.06,.565,-.873],[s*1.114,.377,-.021],[s*1.06,.565,.873]],.034,12)
    }
    const bucket=group(root,-.46,.267,.283,.233)
    cyl(bucket,teal2,0,.17,0,.203,.157,.326,18)
    cyl(bucket,navy,0,.337,0,.182,.192,.012,18)
    ring(bucket,cream,0,.342,0,.203,.024,20).rotation.x=pi/2
    curve(bucket,beam,[[-.214,.321,0],[-.162,.492,0],[0,.567,0],[.163,.492,0],[.214,.321,0]],.019)
    const fishing=group(root,.441,.266,.173,.337)
    stick(fishing,beam,[0,.042,-.622],[0,.299,-.137],.048)
    curve(fishing,light,[[0,.283,-.174],[0,.593,.443],[0,.709,.833],[0,.728,1.182]],.024)
    disk(fishing,teal,0,.196,-.265,.096,.086).rotation.set(0,pi/2,0)
    stick(fishing,chalk,[0,.719,1.181],[0,.031,1.211],.009)
    ball(fishing,berry,0,.098,1.2,.061,.092,.061)
    ball(fishing,chalk,0,.035,1.2,.06,.054,.06)
    for(let i=0;i<3;i++) ring(root,rope,-.471,.28+i*.033,-.501,.229-i*.019,.026,20).rotation.x=pi/2
  }
  if(kind==='house')strawberry()
  else if(kind==='mill')windmill()
  else if(kind==='market')market()
  else if(kind==='dock')dock()
  root.name=kind
  return root
}
