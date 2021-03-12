'use strict';

import RR from '@/assets/water/RR.png'
import ZQ from '@/assets/water/ZQ.png'
import ZZ from '@/assets/water/ZZ.png'

let sourcemap = Object.create(null)

sourcemap.default = new ol.source.Vector()

let stylemap = {
  //矢量边界
  slbj: new ol.style.Style({
    stroke: new ol.style.Stroke({ 
      color: '#888', 
      width: 1
    })
  }),
  //长江干流
  cjgl: new ol.style.Style({
    stroke: new ol.style.Stroke({ 
      color: '#0064FF', //'#48BFFA', //'#1B4F8A', //'#1C83C6'
      width: 3
    })
  }),
  //长江一级支流
  cjyjzl: new ol.style.Style({
    stroke: new ol.style.Stroke({ 
      color: '#1E90FF', //'#3273D4', 
      width: 2
    })
  }),
  //长江二级支流
  cjejzl: new ol.style.Style({
    stroke: new ol.style.Stroke({ 
      color: '#4DA7FF', //'#3273D4', 
      width: 1
    })
  }),
  //行政名称
  xzmc: function(f){
    let name = f.get('name')
    return [new ol.style.Style({
      text: new ol.style.Text({
        //textAlign: 'center', //位置
        //textBaseline: 'middle', //基准线
        font: 'bold 16px 楷体',  //文字样式
        offsetY: -10,
        text: name + "",  //文本内容
        fill: new ol.style.Fill({color: '#000'}),
        //stroke: new ol.style.Stroke({color: 'rgba(255, 255, 255, 0.5)', width: 2})
      })
    }), new ol.style.Style({
      image: new ol.style.Circle({
        radius: 2,
        fill: new ol.style.Fill({ color: '#f00' }),
      })
    })]
  },
  //流域名称
  lymc: function(f){
    let name = f.get('name')
    return new ol.style.Style({
      text: new ol.style.Text({
        //textAlign: 'center', //位置
        //textBaseline: 'middle', //基准线
        font: 'normal 14px 隶书',  //文字样式
        offsetX: 5,
        //offsetY: -10,
        text: name + "",  //文本内容
        fill: new ol.style.Fill({color: '#333'}),
        //stroke: new ol.style.Stroke({color: 'rgba(255, 255, 255, 0.5)', width: 2})
      })
    })
  },
  //重要站点
  zyzd: function(f){
    let stnm = f.get('stnm')
    let sttp = f.get('sttp')
    let src = sttp == 'RR' ? RR : sttp == 'ZQ' ? ZQ : sttp == 'ZZ' ? ZZ : ''
    return src ? [new ol.style.Style({
      text: new ol.style.Text({
        //textAlign: 'center', //位置
        //textBaseline: 'middle', //基准线
        font: 'normal 14px 楷体',  //文字样式
        offsetY: -12,
        text: stnm + "",  //文本内容
        fill: new ol.style.Fill({color: '#333'}),
        //stroke: new ol.style.Stroke({color: 'rgba(255, 255, 255, 0.5)', width: 2})
      })
    }), new ol.style.Style({
      image: new ol.style.Icon({
        src: src,
        scale: .8
      })
    })] : []
  }
}

let zIndex = 49

//流域矢量边界
let ly_slbj = new ol.layer.Vector({
  title: "流域矢量边界",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.slbj,
  zIndex: zIndex - 1
});
//流域_长江干流
let ly_cjgl = new ol.layer.Vector({
  title: "流域_长江干流",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域_长江干流.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.cjgl,
  zIndex: zIndex
});
//流域_长江支流一级
let ly_yjzl = new ol.layer.Vector({
  title: "流域_长江一级支流",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域_长江支流一级.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.cjyjzl,
  zIndex: zIndex
});
//流域_行政名称
let ly_xzmc = new ol.layer.Vector({
  title: "流域_行政名称",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域_行政名称.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.xzmc,
  zIndex: zIndex + 1
});
//流域名称
let ly_lymc = new ol.layer.Vector({
  title: "流域名称",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域_流域名称.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.lymc,
  zIndex: zIndex + 1
});
//流域_重要站点
let ly_zyzd = new ol.layer.Vector({
  title: "流域_重要站点",
  source: new ol.source.Vector({
    url: './static/mapdata/长江流域/长江流域_重要站点.json',
    format: new ol.format.GeoJSON()
  }),
  type: 'base',
  style: stylemap.zyzd,
  zIndex: zIndex + 1
});

export default [ly_slbj, ly_cjgl, ly_yjzl, ly_xzmc, ly_lymc, ly_zyzd]