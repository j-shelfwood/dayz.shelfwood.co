import * as THREE from "three";
// Final image: scene in HDR, ambient occlusion rebuilt from depth, edge-aware blur, then tone mapping.
const VS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const DEPTH = "uniform sampler2D tD;uniform mat4 iP;vec3 P(vec2 u){vec4 c=iP*vec4(vec3(u,texture2D(tD,u).x)*2.-1.,1.);return c.xyz/c.w;}";
const AO = `varying vec2 v;uniform mat4 pP;uniform vec2 px;uniform float rad;${DEPTH}
void main(){vec3 p=P(v);if(-p.z>900.){gl_FragColor=vec4(1.);return;}
vec3 r=P(v+vec2(px.x,0.))-p,l=p-P(v-vec2(px.x,0.)),u=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,o=0.,R=rad*(1.+max(0.,-p.z-20.)*.02);
for(int i=0;i<TAPS;i++){float f=(float(i)+.5)/float(TAPS),t=a+float(i)*2.39996;vec2 s=v+vec2(cos(t),sin(t))*sqrt(f)*R*vec2(pP[0][0],pP[1][1])*.5/-p.z;vec3 q=P(s)-p;float L=length(q);o+=max(0.,dot(n,q)/(L+1e-4)-.08)*smoothstep(R*1.6,R*.3,L);}
gl_FragColor=vec4(clamp(1.-o*2.1/float(TAPS),0.,1.));}`;
const OUT = `varying vec2 v;uniform sampler2D tC,tA;uniform vec2 px;uniform float on,ex;${DEPTH}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(tC,v).rgb;if(on>.5){float z=P(v).z,s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 u=v+vec2(i,j)*px;float k=exp(-abs(P(u).z-z)*8./max(1.,-z*.1));s+=texture2D(tA,u).r*k;w+=k;}c*=mix(1.,s/w,.9);}
c=aces(c*ex);c=pow(c,vec3(1./2.2));vec2 q=v-.5;c*=1.-dot(q,q)*.35;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`;
export class Post {
  constructor(R) { this.R = R; /** Exposure, set per picture. */ this.ex = 0.9; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.s = new THREE.Scene().add(this.quad); const m = (f, u, d = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: Object.fromEntries(Object.entries({ tD: null, iP: new THREE.Matrix4(), px: new THREE.Vector2(), ...u }).map(([k, value]) => [k, { value }])), defines: d, depthTest: false, depthWrite: false }); this.ao = m(AO, { pP: new THREE.Matrix4(), rad: 1.2 }, { TAPS: 14 }); this.out = m(OUT, { tC: null, tA: null, on: 1, ex: 1 }); }
  resize(q) { const s = this.R.getDrawingBufferSize(new THREE.Vector2()); this.a?.depthTexture.dispose(); this.a?.dispose(); this.b?.dispose(); const d = new THREE.DepthTexture(s.x, s.y, THREE.UnsignedInt248Type); d.format = THREE.DepthStencilFormat; this.a = new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples: q.msaa, stencilBuffer: true, depthTexture: d }); this.b = new THREE.WebGLRenderTarget(s.x, s.y); for (const m of [this.ao, this.out]) m.uniforms.px.value.set(1 / s.x, 1 / s.y); this.ao.defines.TAPS = Math.max(1, q.ao); this.ao.needsUpdate = true; }
  pass(m, target) { this.quad.material = m; this.R.setRenderTarget(target); this.R.render(this.s, this.cam); }
  render(scene, cam, q, rad) { const R = this.R; R.setRenderTarget(this.a); R.render(scene, cam); for (const m of [this.ao, this.out]) { m.uniforms.tD.value = this.a.depthTexture; m.uniforms.iP.value.copy(cam.projectionMatrixInverse); } this.ao.uniforms.pP.value.copy(cam.projectionMatrix); this.ao.uniforms.rad.value = rad; if (q.ao) this.pass(this.ao, this.b); const o = this.out.uniforms; o.tC.value = this.a.texture; o.tA.value = this.b.texture; o.on.value = q.ao ? 1 : 0; o.ex.value = this.ex; this.pass(this.out, null); }
}
