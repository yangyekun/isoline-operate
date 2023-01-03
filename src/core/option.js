'use strict';

//红色
const redFill = new ol.style.Fill({ color: '#f00' })
//黑色
const blackFill = new ol.style.Fill({ color: '#000' })
//蓝色
const blueFill = new ol.style.Fill({ color: '#00f' })
//天蓝色
const blueFill2 = new ol.style.Fill({ color: 'rgba(0, 153, 255, 1)' })

//黄色
const activeFill = new ol.style.Fill({ color: 'rgba(255, 204, 51, 1)' })
//水蓝色
//const activeFill = new ol.style.Fill({ color: '#71C6FF' })

//白色
const whiteStroke = new ol.style.Stroke({
  color: 'rgba(255, 255, 255, 1)',
  width: 1
})
const whiteStroke2 = new ol.style.Stroke({
  color: 'rgba(255, 255, 255, .5)',
  width: 1
})
//黑色
const blackStroke = new ol.style.Stroke({
  color: 'rgba(0, 0, 0, 1)',
  width: 1
})


let showMakePoint = true
export default function getOption(){
  return {
    // 地图坐标系
    projection: "EPSG:3857",
  
    lineKey: 'DZX',
    pointKey: 'KZD',
    makeKey: 'make',
  
    //等值线平滑配置
    lineOption: {
      //0: 不平滑  1: 方法一(cardinalCurve ? Catmull-Rom ?)  2: Bezier-p3-point  3: Catmull-Rom-2  4: Catmull-Rom  6: Hermite  7: Lagrange  10: Akima
      cspline: 3, //2
      tension: 0.5, //0.6
      normalize: false, // 正常化，趋于直线
      dpt: false, //显示分割点
      pointsPerSeg: 33, //10, // 插值点数
      
      
      maxPointLength: 40, //0,
      tolerance: 0.35, //0.1,
      defaultSparseOpt: {
        max: 40,
        min: 4,
        tolerance: 0.35, //0.1,
      },
      otherSparseOpt: [
        {line: '0-500', min: 4, max: 6, tolerance: ''},
        {line: "500-1000", min: 5, max: 8, tolerance: ''},
        {line: "1000-5000", min: 10, max: 25, tolerance: ''},
        {line: "5000-", min: 20, max: 50, tolerance: '0.4'}
      ],
  
      //使用方法
      //0: 不抽稀  1: 方法一  2: 方法二  3: 方法三
      sparse: 1
    },
  
    dzxValue: '0',
    lineLevel: ['0','10','25','50','100','250','400'],
    showLineValue: true, //是否显示等值线值
  
    //图层层级
    layerIndex: 6,
    showMake: true, //是否开启添加标记功能 -- 之前的添加标记改编而来
    //标记分为标记和标记点，是否显示标记点
    showMakePoint: showMakePoint,
  
    //存储当前需要编辑的等值线
    _features: new ol.Collection(),
    //存储当前需要编辑的控制点
    _pFeatures: new ol.Collection(),
    
    //存储激活的控制点
    activeKZD: null,
  
    //一些公共的样式
    styles: {
      //标记点样式
      makePoint: new ol.style.Circle({
        radius: 4,
        fill: redFill,
        stroke: whiteStroke2
      }),
      makeValue: { //ol.style.Text的配置项
        font: 'bold 13px sans-serif',
        offsetY: showMakePoint ? -10 : 0,
        fill: blueFill
      },
      //激活后的标记点样式
      makePointActive: new ol.style.Circle({
        fill: activeFill,
        stroke: blackStroke, //whiteStroke2,
        radius: 4
      }),
      makeValueActive: { //ol.style.Text的配置项
        font: 'bold 13px sans-serif',
        offsetY: showMakePoint ? -10 : 0,
        fill: blueFill2
      },
  
      //控制点样式
      linePoint: new ol.style.Style({
        image: new ol.style.Circle({
          fill: blackFill, //blueFill2,
          stroke: whiteStroke,
          radius: 4
        })
      }),
      //激活后的控制点样式
      linePointActive: new ol.style.Style({
        image: new ol.style.Circle({
          fill: activeFill,
          stroke: blackStroke, //whiteStroke,
          radius: 4
        })
      }),
  
      //等值线样式
      lineStyle: new ol.style.Stroke({ 
        color: "red", 
        width: 2 
      }),
      //激活后的等值线样式
      activeLineStyle: new ol.style.Stroke({ 
        color: "#00FEFC",  //"#FFCC33"  71C6FF 1954ee 00f
        width: 3 
      }),
      //等值线分割点
      splitLinePoint: new ol.style.Stroke({color: "blue", width: 1}),
      errLineStroke: new ol.style.Stroke({ color: "#FF9800", width: 3 }),
  
      //等值线值的样式
      lineValue: {
        font: 'bold 13px sans-serif',
        offsetY: 10,
        fill: blueFill,
      }
    }
  }
}