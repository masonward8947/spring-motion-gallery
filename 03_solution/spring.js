// Exact integration of m*x'' + c*x' + k*(x-target) = 0.
export function integrate(s, target, dt, {mass:m, stiffness:k, damping:c}) {
  if (!(m>0 && k>0 && c>=0)) throw new Error('Invalid spring parameters');
  if (dt<=0) return s;
  const x=s.x-target, v=s.v;
  const a=c/(2*m), disc=a*a-k/m;
  if (Math.abs(disc)<1e-9) {
    const e=Math.exp(-a*dt), b=v+a*x;
    s.x=target+e*(x+b*dt);
    s.v=e*(v-a*b*dt);
  } else if(disc<0) {
    const w=Math.sqrt(-disc), e=Math.exp(-a*dt);
    const cs=Math.cos(w*dt), sn=Math.sin(w*dt), b=(v+a*x)/w;
    s.x=target+e*(x*cs+b*sn);
    s.v=e*((-a*x+b*w)*cs+(-a*b-w*x)*sn);
  } else {
    const q=Math.sqrt(disc), r1=-a+q, r2=-a-q;
    const A=(v-r2*x)/(r1-r2), B=x-A;
    s.x=target+A*Math.exp(r1*dt)+B*Math.exp(r2*dt);
    s.v=A*r1*Math.exp(r1*dt)+B*r2*Math.exp(r2*dt);
  }
  return s;
}
