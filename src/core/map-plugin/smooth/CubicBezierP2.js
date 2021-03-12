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
    extrapoints[i] = [
      midpoints[backi][0] + offsetx,
      midpoints[backi][1] + offsety
    ]
  }     
   
  let controlPoint = []
  //生成3控制点，产生贝塞尔曲线 
  for(let i = 0 ;i < originCount ; i++){ 
    controlPoint[0] = originPoint[i]; 
    //let extraindex = 2 * i; 
    controlPoint[1] = extrapoints[i]; 
    //let extranexti = (extraindex + 2) % (2 * originCount); 
    //controlPoint[2] = extrapoints[extranexti]; 
    let nexti = (i + 1) % originCount; 
    controlPoint[2] = originPoint[nexti];     
    let u = 1; 
    while(u >= 0){ 
      //存入曲线点  
      curvePoint.push( bezier2func(u, controlPoint) ); 
      //u的步长决定曲线的疏密 
      u -= 0.005; 
    }     
  } 

  return curvePoint
} 
//二次贝塞尔曲线 
function bezier2func(uu, controlP){ 
  let partX0 = controlP[0][0] * uu * uu; 
  let partX1 = 2 * controlP[1][0] * uu * (1 - uu); 
  let partX2 = controlP[2][0] * (1 - uu) * (1 - uu);    
  let partX = partX0 + partX1 + partX2;

  let partY0 = controlP[0][1] * uu * uu; 
  let partY1 = 2 * controlP[1][1] * uu * (1 - uu); 
  let partY2 = controlP[2][1] * (1 - uu) * (1 - uu);    
  let partY = partY0 + partY1 + partY2;  

  return [partX, partY]
}  

export default createCurve