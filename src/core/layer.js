'use strict';

import tools from './util/tools'

export default function initLayer(_option, context){
  let mapLayer = Object.create(null)
  initLineLayer(_option, mapLayer, context.interaction)
  initPointLayer(_option, mapLayer)
  initRainLayer(_option, mapLayer)

  return mapLayer
}

//等值线图层
function initLineLayer(_option, mapLayer, interaction){
  let lineOption = _option.lineOption
  let map = _option.map

  let valueStyle = Object.create(null);
  tools.addVectorMapLayer({
    map: map,
    parent: mapLayer,
    lname: 'lineLayer',
    source: new ol.source.Vector({ features: [] }),
    style: function(f) {
      //console.log(f)
      let type = f.get('type');
      let geometrys = f.getGeometry()
      //let typeGeom = geometrys.getType();

      let cspline = lineOption.cspline != 0
      let csp = geometrys, line = null

      if(cspline){
        csp = csp.cspline(lineOption);
        line = csp
      }
      
      f.set('line', line)

      let isactive = interaction.activeLine === f && (interaction.AddLineState || interaction.clickType == 'singleclick')
      let stroke = opt.styles.lineStyle
      if(isactive){
        stroke = opt.styles.activeLineStyle
      }else if(f.get('errline')){
        stroke = opt.styles.errLineStroke
      }

      let styles = [//等值线
        new ol.style.Style({	
          stroke: stroke,
          geometry: line
        })
      ]

      //分割点
      if(cspline && lineOption.dpt){
        styles.push(
          new ol.style.Style({	
            image: new ol.style.Circle({ 
              stroke: _option.styles.splitLinePoint, 
              radius: 1
            }),
            geometry: new ol.geom.MultiPoint(csp.getCoordinates())
          })
        )
      }

      if(_option.showLineValue && (type === _option.lineKey)){
        //等值线的值
        let value = f.get('value').split(',')[0]
        
        let text = valueStyle[ value ] ? valueStyle[ value ] : valueStyle[ value ] = new ol.style.Text(Object.assign(_option.styles.lineValue, {
          text: value
        }));

        styles.push(new ol.style.Style({
          text: text,
          geometry: new ol.geom.Point(geometrys.getFirstCoordinate()) 
        }),
        new ol.style.Style({
          text: text,
          geometry: new ol.geom.Point(geometrys.getLastCoordinate()) 
        }))
      }
      return styles
    },
    type: _option.lineKey,
    zIndex: _option.layerIndex
  })
}

//控制点图层
function initPointLayer(_option, mapLayer){
  let _pFeatures = _option._pFeatures
  let map = _option.map

  tools.addVectorMapLayer({
    map: map,
    parent: mapLayer,
    lname: 'linePointLayer',
    source: new ol.source.Vector({
      features: _pFeatures
    }),
    style: function(f) {
      //console.log(f)
      return f.get('index') === _option.activeKZDIndex ? _option.styles.linePointActive : _option.styles.linePoint
    },
    type: _option.pointKey,
    zIndex: _option.layerIndex
  })
}

//标记图层
function initRainLayer(_option, mapLayer){
  let map = _option.map

  _option.showMake && tools.addVectorMapLayer({
    map: map,
    parent: mapLayer,
    lname: 'makePointLayer',
    source: new ol.source.Vector({
      features: []
    }),
    style: function(f) {
      let geometrys = f.getGeometry()
      let value = f.get('value')
      let styles = []

      if(_option.showMakePoint){
        styles.push(
          new ol.style.Style({
            image: _option.styles.makePoint,
            geometry: geometrys//.clone()
          })
        )
      }

      styles.push(
        new ol.style.Style({
          text: new ol.style.Text(Object.assign(_option.styles.makeValue, {
            text: value + ''
          })),
          geometry: geometrys//.clone()
        })
      )
      
      return styles
    },
    type: _option.makeKey,
    zIndex: _option.layerIndex
  });
}
