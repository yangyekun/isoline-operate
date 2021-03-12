function createCurve(originPoint, option){ 
  //控制点收缩系数 ，经调试0.6较好
  let scale = option.tension || 0.6; 

  let originCount = originPoint.length
  let curvePoint = []
  let midpoints = []
  //生成中点      
  for(let i = 0 ;i < originCount ; i++){     
    let nexti = (i + 1) % originCount; 
    midpoints.push([
      (originPoint[i][0] + originPoint[nexti][0])/2.0,
      (originPoint[i][1] + originPoint[nexti][1])/2.0
    ])
  }     
   
  //平移中点 
  let extrapoints = []
  for(let i = 0 ;i < originCount ; i++){ 
    let nexti = (i + 1) % originCount; 
    let backi = (i + originCount - 1) % originCount; 
    let midinmid = [
      (midpoints[i][0] + midpoints[backi][0])/2.0,
      (midpoints[i][1] + midpoints[backi][1])/2.0
    ]
    let offsetx = originPoint[i][0] - midinmid[0]; 
    let offsety = originPoint[i][1] - midinmid[1]; 
    let extraindex = 2 * i; 
    extrapoints[extraindex] = [
      midpoints[backi][0] + offsetx,
      midpoints[backi][1] + offsety
    ]
    //朝 originPoint[i]方向收缩  
    let addx = (extrapoints[extraindex][0] - originPoint[i][0]) * scale; 
    let addy = (extrapoints[extraindex][1] - originPoint[i][1]) * scale; 
    extrapoints[extraindex] = [
      originPoint[i][0] + addx,
      originPoint[i][1] + addy
    ]
      
    let extranexti = (extraindex + 1) % (2 * originCount); 
    extrapoints[extranexti] = [
      midpoints[i][0] + offsetx,
      midpoints[i][1] + offsety
    ]
    //朝 originPoint[i]方向收缩  
    addx = (extrapoints[extranexti][0] - originPoint[i][0]) * scale; 
    addy = (extrapoints[extranexti][1] - originPoint[i][1]) * scale; 
    extrapoints[extranexti] = [
      originPoint[i][0] + addx,
      originPoint[i][1] + addy
    ]
  }     
   
  let controlPoint = []
  //生成4控制点，产生贝塞尔曲线 
  for(let i = 0 ;i < originCount ; i++){ 
    controlPoint[0] = originPoint[i]; 
    let extraindex = 2 * i; 
    controlPoint[1] = extrapoints[extraindex + 1]; 
    let extranexti = (extraindex + 2) % (2 * originCount); 
    controlPoint[2] = extrapoints[extranexti]; 
    let nexti = (i + 1) % originCount; 
    controlPoint[3] = originPoint[nexti];     
    let u = 1; 
    while(u >= 0){ 
      //存入曲线点  
      curvePoint.push( bezier3func(u, controlPoint) ); 
      //u的步长决定曲线的疏密 
      u -= 0.005; 
    }     
  } 

  return curvePoint
} 
//三次贝塞尔曲线 
function bezier3func(uu, controlP){ 
  let partX0 = controlP[0][0] * uu * uu * uu; 
  let partX1 = 3 * controlP[1][0] * uu * uu * (1 - uu); 
  let partX2 = 3 * controlP[2][0] * uu * (1 - uu) * (1 - uu); 
  let partX3 = controlP[3][0] * (1 - uu) * (1 - uu) * (1 - uu);    
  let partX = partX0 + partX1 + partX2 + partX3;  

  let partY0 = controlP[0][1] * uu * uu * uu; 
  let partY1 = 3 * controlP[1][1] * uu * uu * (1 - uu); 
  let partY2 = 3 * controlP[2][1] * uu * (1 - uu) * (1 - uu); 
  let partY3 = controlP[3][1] * (1 - uu) * (1 - uu) * (1 - uu);    
  let partY = partY0 + partY1 + partY2 + partY3;  

  return [partX, partY]
}    

export default createCurve