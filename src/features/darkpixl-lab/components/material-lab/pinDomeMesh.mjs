import * as THREE from 'three'

/** Split shared edges together, so a curved crown never develops T-junctions. */
export function subdivideDome(flat, maxEdge = .025) {
  const p = flat.attributes.position
  const points = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), 0])
  let triangles = Array.from(flat.index.array)
  const key = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`
  for (let pass = 0; pass < 14; pass++) {
    const splits = new Map()
    for (let i = 0; i < triangles.length; i += 3) {
      for (let e = 0; e < 3; e++) {
        const a = triangles[i + e], b = triangles[i + (e + 1) % 3], k = key(a, b)
        if (splits.has(k)) continue
        const pa = points[a], pb = points[b]
        if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) <= maxEdge) continue
        splits.set(k, points.length)
        points.push([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, 0])
      }
    }
    if (!splits.size) break
    const next = []
    for (let i = 0; i < triangles.length; i += 3) {
      const [a,b,c] = triangles.slice(i,i+3)
      const ab=splits.get(key(a,b)), bc=splits.get(key(b,c)), ca=splits.get(key(c,a))
      const count=Number(ab!==undefined)+Number(bc!==undefined)+Number(ca!==undefined)
      if(count===3) next.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca)
      else if(count===0) next.push(a,b,c)
      else {
        // Rotate the triangle until its first edge is split and the last is not.
        let u=a,v=b,w=c,m=ab,n=bc
        if(ca!==undefined && ab===undefined){u=c;v=a;w=b;m=ca;n=ab}
        else if(bc!==undefined && ca===undefined){u=b;v=c;w=a;m=bc;n=ca}
        if(count===1) next.push(u,m,w,m,v,w)
        else {
          // For two splits rotate to the shared middle vertex.
          if(ab!==undefined && bc!==undefined){u=a;v=b;w=c;m=ab;n=bc}
          else if(bc!==undefined && ca!==undefined){u=b;v=c;w=a;m=bc;n=ca}
          else {u=c;v=a;w=b;m=ca;n=ab}
          next.push(u,m,w,m,n,w,m,v,n)
        }
      }
    }
    triangles = next
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3))
  geometry.setIndex(triangles)
  const result = geometry.toNonIndexed()
  geometry.dispose()
  result.computeVertexNormals()
  return result
}
