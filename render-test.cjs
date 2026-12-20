"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),T=require("./three.min.js");
const {renderRatio,updateVisibleScene}=vm.runInNewContext(
  fs.readFileSync("world.js","utf8")+";({renderRatio,updateVisibleScene})"
);
for(const [w,h] of [[390,844],[1280,720],[1920,1080],[2560,1440],[3840,2160]]){
  for(const dpr of [1,1.5,2,3])for(const studio of [false,true]){
    const high=renderRatio(2,dpr,w,h,studio),ultra=renderRatio(3,dpr,w,h,studio);
    assert(high>=1&&ultra>=high);
    assert(high>=renderRatio(1,dpr,w,h,studio));
    assert(w*h*high**2<=Math.max(w*h,2764800)+1);
    assert(w*h*ultra**2<=Math.max(w*h,4608000)+1);
  }
}
const scene=new T.Scene(),car=new T.Group(),road=new T.Group();
const body=new T.Group(),cockpit=new T.Group(),wheel=new T.Group();
scene.add(car,road);
car.userData.vehicle=true;
car.add(body,cockpit);
body.add(wheel);
wheel.position.set(.8,.34,1.2);
cockpit.position.set(-.36,1,0);
for(let i=0;i<100;i++){
  car.position.set(i*.8,0,-i*2);
  car.rotation.y=i*.11;
  road.visible=i%3===0;
  car.visible=i%4!==0;
  cockpit.visible=i%2===1;
  body.visible=!cockpit.visible;
  const active=cockpit.visible?cockpit:wheel;
  const inactive=cockpit.visible?wheel:cockpit;
  const before=inactive.matrixWorld.clone();
  updateVisibleScene(scene);
  assert(inactive.matrixWorld.equals(before));
  const actual=active.matrixWorld.clone();
  scene.updateMatrixWorld(true);
  if(car.visible)assert(actual.equals(active.matrixWorld));
}
console.log("Render budgets and visible vehicle transforms passed");
