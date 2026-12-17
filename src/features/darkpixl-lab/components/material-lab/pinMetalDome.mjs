import * as THREE from 'three'

/** A smooth membrane over the SVG's filled strokes. Unlike nearest-edge height,
 * solving the Poisson equation has no medial-axis crease at line junctions.
 * The square root produces an elliptical/tubular section on a straight strip.
 * @param {THREE.Shape} shape
 * @param {number} samples
 */
export function metalDomeField(shape, samples) {
  const contours=[shape.getPoints(samples),...shape.holes.map(hole=>hole.getPoints(samples))]
  const box=new THREE.Box2().setFromPoints(contours.flat())
  const step=.002
  const x0=box.min.x-step*2,y0=box.min.y-step*2
  const width=Math.ceil((box.max.x-x0)/step)+3,height=Math.ceil((box.max.y-y0)/step)+3
  const mask=new Uint8Array(width*height), active=[]
  // THREE closes shape holes during triangulation even when Path.autoClose is
  // false. The height field must close them too, or scanlines leave flat tears.
  const segments=contours.flatMap(points=>points.map((a,i)=>[a,points[(i+1)%points.length]]).filter(([a,b])=>!a.equals(b)))
  for(let y=1;y<height-1;y++) {
    const py=y0+y*step, intersections=[]
    for(const [a,b] of segments) if((a.y>py)!==(b.y>py)) intersections.push(a.x+(py-a.y)*(b.x-a.x)/(b.y-a.y))
    intersections.sort((a,b)=>a-b)
    for(let i=0;i+1<intersections.length;i+=2) {
      const start=Math.max(1,Math.ceil((intersections[i]-x0)/step))
      const end=Math.min(width-2,Math.floor((intersections[i+1]-x0)/step))
      for(let x=start;x<=end;x++){const index=y*width+x;mask[index]=1;active.push(index)}
    }
  }
  const field=new Float32Array(mask.length)
  // Successive over-relaxation converges quickly across the narrow metal strips.
  for(let iteration=0;iteration<160;iteration++) {
    let change=0
    for(const i of active) {
      const next=(field[i-1]+field[i+1]+field[i-width]+field[i+width]+step*step)/4
      const delta=1.55*(next-field[i]);field[i]+=delta;change=Math.max(change,Math.abs(delta))
    }
    if(change<1e-8) break
  }
  let peak=0
  for(const i of active) peak=Math.max(peak,field[i])
  const bins=new Map(),cell=.025
  for(const segment of segments) {
    const [a,b]=segment
    for(let x=Math.floor(Math.min(a.x,b.x)/cell)-1;x<=Math.floor(Math.max(a.x,b.x)/cell)+1;x++)
      for(let y=Math.floor(Math.min(a.y,b.y)/cell)-1;y<=Math.floor(Math.max(a.y,b.y)/cell)+1;y++) {
        const key=`${x}:${y}`,bucket=bins.get(key)??[];bucket.push(segment);bins.set(key,bucket)
      }
  }
  return (x,y)=>{
    // Pin the exact SVG boundary to the collar despite subpixel grid coverage.
    let distance=Infinity
    for(const [a,b] of bins.get(`${Math.floor(x/cell)}:${Math.floor(y/cell)}`)??[]) {
      const dx=b.x-a.x,dy=b.y-a.y
      const t=THREE.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
      distance=Math.min(distance,Math.hypot(x-a.x-t*dx,y-a.y-t*dy))
    }
    if(distance<1e-6 || !peak) return 0
    const gx=(x-x0)/step,gy=(y-y0)/step,ix=Math.floor(gx),iy=Math.floor(gy),tx=gx-ix,ty=gy-iy
    const at=(a,b)=>field[b*width+a]??0
    const value=(1-ty)*((1-tx)*at(ix,iy)+tx*at(ix+1,iy))+ty*((1-tx)*at(ix,iy+1)+tx*at(ix+1,iy+1))
    // Sub-grid collar blends continuously into the membrane.
    return Math.sqrt(Math.max(0,value)/peak)*Math.min(1,distance/(step*.65))
  }
}
