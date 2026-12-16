import * as T from 'three'

// Shared with the shader's per-face style attribute. Keep independent of
// sector creation order: a tower shouldn't change occupants on a return trip.
export const styles = {
  STREET: 0,
  OFFICE: 1,
  LEGACY: 2,
  HOTEL: 3,
  RIBBED: 4,
  PARK: 5,
  NORTH: 6,
  SKY: 7,
  GLASS: 8,
  PLAZA: 9,
} as const
const { STREET, OFFICE, LEGACY, HOTEL, RIBBED, PARK, NORTH, SKY, GLASS, PLAZA } = styles

const byId = new Map<string, number>([
  ['947f6fc4', OFFICE], // Grand Front A
  ['e5c9ed82', NORTH],
  ['f0c33738', PARK], // Grand Green
  ['4fbf020a', GLASS],
  ['9dcffdb5', SKY], // Inogate, Umeda Sky Building
  ['174f3137', GLASS],
  ['79363be9', GLASS],
  ['eb24020a', GLASS], // DT, Breeze, Fukoku
  ['8fc8508b', LEGACY],
  ['ea9a620d', LEGACY],
  ['8e4695fb', LEGACY],
  ['5ee6e0d5', LEGACY],
  ['a92e275e', LEGACY],
  ['f62b1869', LEGACY],
  ['c1d78a73', LEGACY],
  ['7db6a1f4', GLASS],
  ['a35e5411', RIBBED],
  ['bb821372', PLAZA], // HERBIS ENT and Hilton
  ['ebeca38a', RIBBED],
  ['968e7111', RIBBED],
  ['ddb54323', RIBBED],
  ['e8020f1e', RIBBED],
  ['131:-543', PLAZA],
  ['135:-551', PLAZA], // Grand Front Owners Tower and roof
])

export function frontage(id: string, high: number, z: number) {
  // The source meshes combine B and C in the north and the much shorter
  // Gate offices and Gran Respire guest rooms in the south.
  if (id === '99632e72') return z < -400 ? RIBBED : OFFICE
  if (id === '2ed9445d') return high > 100 ? HOTEL : OFFICE
  return byId.get(id) ?? STREET
}

// The survey UVs address a daylight atlas. Lighting and window reveals use a
// separate metre axis along each plane; looking up through glass shows more
// ceiling, not a rotated or stretched copy of the site photograph.
export function facade(atlas: T.Texture | null) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: atlas } },
    defines: atlas ? { ...styles, SURVEY_IMAGE: 1 } : { ...styles },
    vertexShader: `
      attribute vec3 front;
      varying vec3 world, norm;
      varying float column;
      flat varying vec2 address;
      varying vec2 tex;
      void main(){
        column=front.x;address=front.yz;tex=uv;world=position;norm=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      varying vec3 world,norm;
      varying float column;
      flat varying vec2 address;
      varying vec2 tex;

      float hash(vec2 p) {
        vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float line(float d,float halfWidth,float aa){
        return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
      }
      // Neutral shop bays outside the documented tenant frontages. Recessed
      // reveals and two display depths supply parallax without extra buildings.
      vec3 lowerFloor(vec2 p,vec2 slope,vec3 reflected,float seed){
        vec2 uv=p/vec2(3.84,4.1);
        float bay=floor(uv.x);
        float unit=hash(vec2(floor(bay/2.),seed*100.));
        vec2 f=fract(uv);
        vec2 edge=min(f,1.-f);
        vec2 back=f+slope*.42;
        vec3 lamp=mix(vec3(1.,.57,.292),vec3(.83,.92,1.),smoothstep(.47,.82,unit));
        float open=step(.24,unit);
        float inside=step(0.,min(back.x,1.-back.x))*step(.12,back.y)*step(back.y,.91);
        vec2 rack=vec2(uv.x,f.y)+slope*.156;
        vec2 cell=vec2(rack.x*(7.+floor(unit*9.)),rack.y*(3.+floor(unit*2.)));
        float book=hash(floor(cell));
        float shelf=step(.067,rack.y)*step(rack.y,.741)*step(.4,unit);
        float divider=step(.05,fract(cell.x))*step(.085,fract(cell.y));
        float item=divider*step(fract(cell.y),.57+.38*book)*step(.18,book);
        vec3 stock=mix(vec3(.13,.17,.164),vec3(.53,.183,.081),book);
        stock=mix(stock,vec3(.78,.633,.43),step(.77,book));
        float cornice=line(f.y-.851,.009,.0025);
        float upright=step(.031,edge.x)*step(.007,abs(f.x-.5));
        float glass=upright*step(.062,f.y)*step(f.y,.832);
        vec3 wall=lamp*mix(.07,.19,unit)*(.28+.72*f.y);
        float uprights=step(.019,fract(rack.x*2.));
        float edgeLight=line(fract(cell.y)-.968,.018,.009)*uprights;
        vec3 display=lamp*(.046+inside*.089+step(.72,back.y)*.077);
        display*=mix(1.,.39,step(1.,back.y));
        display=mix(display,vec3(.026)+.46*stock*lamp*item+lamp*.38*edgeLight,shelf);
        display*=.3+.7*uprights;
        display+=lamp*.88*line(back.y-.781,.018,.008)*step(.22,fract(back.x*3.));
        vec3 shade=vec3(.055,.052,.046)*(.45+.16*unit+.19*cos(f.y*358.));
        vec3 color=mix(wall,reflected+mix(shade,display,open),glass);
        float post=line(edge.x-.015,.009,.002);
        color+=vec3(.064,.059,.055)*post+lamp*cornice*open*1.43;
        float handle=line(abs(f.x-.5)-.032,.004,.002)*line(f.y-.311,.092,.006);
        color+=vec3(.244,.198,.136)*handle*step(.81,unit);
        color*=1.-.5*line(f.y-.692,.009,.002);
        return color*(.46+.54*smoothstep(.0,.33,f.y));
      }
      void main(){
        int kind=int(address.y+.5);
        float y=world.y,seed=address.x;
        float l=length(world-cameraPosition);
        vec3 view=(world-cameraPosition)/max(l,.001);
        vec3 normalDir=norm/max(length(norm),.001);
        float facing=abs(dot(view,normalDir));
        vec2 slope=vec2(dot(view.xz,vec2(normalDir.z,-normalDir.x)),view.y)/max(.38,facing);
        bool hotel=kind==HOTEL||kind==PLAZA||(kind==RIBBED&&y>83.)||
                    (kind==NORTH&&y>49.)||(kind==PARK&&y>124.);
        bool bronze=kind==RIBBED||kind==PLAZA||(kind==NORTH&&y<49.);
        bool glass=kind==OFFICE||kind==GLASS||kind==PARK||kind==SKY;
        bool street=kind==STREET;
        vec2 pitch=street ? vec2(1.37+1.09*fract(seed*13.),3.26+.69*fract(seed*9.)) :
          hotel ? vec2(1.86,3.81) : glass ? vec2(1.72,4.36) : vec2(1.59,3.73);
        if(kind==NORTH)pitch=hotel?vec2(1.88,3.57):vec2(1.59,4.37);
        if(kind==SKY)pitch=vec2(1.86,4.17);
        vec2 grid=vec2(column,y-4.1)/pitch;
        vec2 f=fract(grid),index=floor(grid),edge=min(f,1.-f);
        vec2 aa=clamp(fwidth(grid)*.54,vec2(.003),vec2(.093));
        float row=hash(vec2(index.y,seed*181.));
        float run=hotel?2.:(glass?9.:4.);
        float office=hash(vec2(floor(index.x/run),index.y)+seed*185.);
        float pane=hash(index+seed*381.);
        float lit=hotel ? step(.54,office) : step(.42,office*.64+row*.32+pane*.04);
        float tungsten=hotel?.96:.13+.4*row+.18*office+.23*seed;
        vec3 light=mix(vec3(.82,.936,1.),vec3(1.,.524,.216),smoothstep(.29,.94,tungsten));
        float shine=pow(1.-min(1.,facing),2.);
        vec3 reflected=mix(vec3(.011,.022,.037),vec3(.045,.073,.094),shine);
        reflected+=vec3(.009,.011,.013)*sin(y*.16+column*.066+seed*98.);
        reflected*=.67+.24*pane+.18*step(.72,fract((column+2.31*y)/15.));

        vec2 reveal=vec2(.024,.094);
        if(street)reveal=vec2(.041+.141*fract(seed*4.),.085+.159*fract(seed*7.));
        else if(kind==LEGACY)reveal=vec2(.038,.197);
        else if(bronze)reveal=vec2(.104,.086);
        else if(hotel)reveal=vec2(.066,.102);
        if(kind==SKY)reveal=vec2(.024,.062);
        vec2 clear=smoothstep(reveal-aa,reveal+aa,edge);
        vec2 room=vec2(grid.x,f.y)+slope*.16;
        float blinds=step(.71+.27*office-.44*pane,f.y);
        float slats=.59+.23*cos(f.y*164.)*(1.-smoothstep(.005,.021,aa.y));
        float drape=step(.64+.3*pane,fract(grid.x*.5))*(.6+.15*cos(46.*grid.x));
        float furniture=step(room.y,.29+.14*hash(vec2(floor(room.x*3.),index.y)));
        float soffit=line(room.y-.826,.02,aa.y)*step(.12,fract(room.x*.48));
        float brightness=(.114+office*.19)*(.53+.72*f.y);
        brightness*=1.-furniture*.74;
        brightness+=soffit*.89;
        brightness*=1.-(hotel?drape:blinds*slats);
        vec3 windowLight=light*lit*brightness;
        vec3 frame=bronze?vec3(.181,.139,.103):glass?vec3(.021,.032,.041):
          mix(vec3(.044,.047,.051),vec3(.175,.148,.118),fract(4.*seed));
        if(kind==LEGACY||kind==PLAZA)frame=vec3(.171,.161,.141);
        if(kind==NORTH&&bronze)frame=vec3(.222,.176,.111);
        frame*=.69+.24*step(.5,f.x)+.24*step(.5,f.y);
        vec3 color=mix(frame,reflected+windowLight,clear.x*clear.y);
        float fin=line(edge.x,.025,aa.x);
        float slab=line(edge.y-.06,.012,aa.y);
        if(glass)color+=vec3(.061,.074,.08)*slab;
        if(bronze)color+=vec3(.096,.067,.038)*fin;
        if(kind==LEGACY||kind==OFFICE)color*=1.-.38*line(edge.y,.019,aa.y);
        if(kind==GLASS)color+=vec3(.039,.05,.051)*fin;
        if(y<4.1)color=lowerFloor(vec2(column,y),slope,reflected,seed);
        #ifdef SURVEY_IMAGE
          vec3 captured=texture2D(atlas,tex).rgb;
          float gray=dot(captured,vec3(.21,.72,.07));
          // Retain original panes, bracing, services and plant roofs.
          // Grand Green's pre-completion blue site wrap is not lit as glass.
          vec3 plate=mix(vec3(gray),captured,.52)*vec3(.231,.203,.197);
          bool wall=abs(normalDir.y)<.65;
          if(!wall)color=plate*.61;
          else if(street)color=plate*.92+color*.29;
          else if(kind==SKY){
            float shaft=smoothstep(32.,46.,y)*(1.-smoothstep(135.,143.,y));
            color=plate*.97+(reflected+windowLight*.58)*clear.x*clear.y*shaft;
          }else color=color*.91+plate*.216;
        #endif
        color=mix(color,vec3(.022,.031,.054),1.-exp(-l*l*.0000028));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  })
}
