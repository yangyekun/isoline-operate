'use strict';
import watch from './util/watch'
import tools from './util/tools'

const ChildrenHTML = `
  <div class="wm-tool-item toolhand">
    <select id="isoline_value"></select>
    <b id="add_isoline" class="wm-button mini" title="添加等值线"><i class="wm-icon icon-tianjiaxian"></i></b>
    <b id="isoline_split" class="wm-button mini" title="裁剪：点击等值线进行切割"><i class="wm-icon icon-caijian"></i></b>
    <b id="isoline_transform" class="wm-button mini" title="变形：选择要素进行平移、拉伸及旋转操作，按住ctrl键可单边拉伸"><i class="wm-icon icon-bianxingweiyi"></i></b>
    <b id="isoline_offset" class="wm-button mini" title="偏移：拖动要素以偏移几何体，使用Ctrl键复制功能"><i class="wm-icon icon-pianyi"></i></b>
    <button id="isoline_revoke" class="wm-button mini" title="撤销" disabled><b class="wm-icon icon-undo"></b></button>
    <button id="isoline_recovery" class="wm-button mini" title="恢复" disabled><b class="wm-icon icon-huifu"></b></button>
  </div>
`

const states = ['AddLineState', 'AddMakeState', 'splitState', 'transformState', 'offsetState']

export default function createEle(el, context) {
  let $el = $(el)
  if(!$el.size()){
    $el = $('<div class="isoline_tools"></div>')
    $('body').append($el)
  }
  
  $el.addClass('isoline_tools').html(ChildrenHTML)

  let _option = context._option
  let interaction = context.interaction
  interaction.cancelState = function cancelState(type){
    states.forEach(item=>{
      if(type !== item){
        interaction[ item ] = false
      }else{
        interaction[ item ] = !interaction[ item ]
      }
    })
  }

  //历史记录
  let mHistory = context.mHistory
  mHistory.pushed = function(index, data, datas){
    $el.find('#isoline_revoke').prop('disabled', !(datas.length && index > 0))
    $el.find('#isoline_recovery').prop('disabled', index >= datas.length - 1)
  }
  mHistory.callback = function(index, data, datas){
    //console.log(data)
    interaction.cancelState()
    mHistory.pushed(index, data, datas)
  
    context.evalLayer(data)
  }

  //标记
  if(_option.showMake){
    $el.find('#add_isoline').after(' <b id="add_make" class="wm-button mini" title="添加标记"><i class="wm-icon icon-tianjiabiaoji1"></i></b>')
  }

  //填充等值线值
  let selectHtml = createOptHtml(_option.lineLevel)
  $el.find('#isoline_value').html(selectHtml).on('change', function(){
    _option.dzxValue = $(this).val()
  })

  //绑定事件
  addEleEvent($el, interaction.cancelState, mHistory)

  //绑定状态
  addWatch($el, _option, interaction)

  //右键菜单
  createMenu(context)

  //绑定地图事件
  addEvent(_option.map, context)

  //键盘事件
  addEvent2(context)
}

function createOptHtml(data, select){
  return data.reduce((html, item) => {
    return html + `<option value="${item}" ${item === select ? 'selected' : ''}>${item}</option>`
  }, '')
}

//绑定事件
function addEleEvent($el, cancelState, mHistory){
  $el
  .on("click", '#add_isoline', function (event) {//新增等值线
    cancelState('AddLineState')
  })
  .on("click", '#add_make', function (event) {//新增标记
    cancelState('AddMakeState')
  })
  .on("click", '#isoline_split', function (event) {//剪切
    cancelState('splitState')
  })
  .on("click", '#isoline_transform', function (event) {//转换
    cancelState('transformState')
  })
  .on("click", '#isoline_offset', function (event) {//offset
    cancelState('offsetState')
  })
  .on("click", '#isoline_revoke', function (event) {//撤销操作
    mHistory.back()
  })
  .on("click", '#isoline_recovery', function (event) {//撤销操作
    mHistory.forward()
  })
}


function addWatch($el, _option, interaction){
  //添加等值线状态
  watch.def(interaction, 'AddLineState', {
    set: function(value){
      if(value){//开始绘制
        //消息提示：
        //compont.alertMsg('点击地图生成控制点，右键结束', 3000)
        //opt.Modifyable = true
        interaction.activeLine = null
        _option._pFeatures.clear()
        $el.find('#add_isoline').addClass('active')
        interaction.start(_option.map, _option.dzxValue)
      }else{//绘制结束
        $el.find('#add_isoline').removeClass('active')
        interaction.end(_option.dzxValue)
      }
    },
    value: false
  })

  //添加标记状态
  _option.showMake && watch.def(interaction, 'AddMakeState', {
    set: function(value){
      if(value){//开始绘制
        //消息提示：
        //compont.alertMsg('点击地图生成标记', 3000)
        $el.find('#add_make').addClass('active')
        interaction.startDrawMake(_option.map)
      }else{
        $el.find('#add_make').removeClass('active')
        if(interaction.drawMakeed){//绘制结束
          layer.prompt({
            title: '输入标记值', 
            value: '',
          }, function(text, index){
            //layer.msg('数值不符合规范！', {icon: 0, time: 1000});
            interaction.endDrawMake(text)
            layer.close(index);
          })
        }else{//取消绘制
          interaction.endDrawMake()
        }
      }
    },
    value: false
  });

  //裁剪状态
  watch.def(interaction, 'splitState', {
    set: function(value){
      if(value){
        _option.clear()
        //消息提示：
        //compont.alertMsg('点击等值线进行切割')
        $el.find('#isoline_split').addClass('active')
      }else{
        $el.find('#isoline_split').removeClass('active')
      }
      interaction.setSplitActive(value)
    },
    value: false
  })

  //转换状态
  watch.def(interaction, 'transformState', {
    set: function(value){
      if(value){
        _option.clear()
        //消息提示：
        //compont.alertMsg('选择要素进行平移、拉伸及旋转操作', 3000)
        //compont.alertMsg('按住ctrl键可单边拉伸', 3000)
        $el.find('#isoline_transform').addClass('active')
      }else{
        $el.find('#isoline_transform').removeClass('active')
      }
      interaction.setTransformActive(value)
    },
    value: false
  })

  //offset状态
  watch.def(interaction, 'offsetState', {
    set: function(value){
      if(value){
        _option.clear()
        //消息提示：
        //compont.alertMsg('选择要素进行offset操作', 3000)
        //compont.alertMsg('按住ctrl键可复制', 3000)
        $el.find('#isoline_offset').addClass('active')
      }else{
        $el.find('#isoline_offset').removeClass('active')
      }
      interaction.setOffsetActive(value)
    },
    value: false
  })
}

function createMenu(context){
  if(!context.$contextmenu){
    context.$contextmenu = $('<ul class="contextmenu isoline-mapmenu"></ul>')
    $('body').append(context.$contextmenu)
  }

  let _option = context._option
  let interaction = context.interaction
  context.$contextmenu.on('click','li',function(){
    let type = $(this).attr('type')
    let f = context.activeF;
    let ty = f ? f.get('type') : undefined
    //如果 f 的类型是控制点，那么 l = interaction.activeLine
    //如果 f 的类型是等值线，那么 l = f
    //如果 f 的类型是标记，那么 l = undefined
    let l = ty == _option.lineKey ? f : ty == _option.pointKey ? interaction.activeLine : undefined;
  
    if(type == 'delline'){//删除等值线
      delline(l, context)
    }else if(type == 'delpoint'){//删除控制点
      dellinepoint2(f.get('index'), l, interaction)
    }else if(type == 'editval'){//修改等值线值
      let value = l.get('value')
      value = value.split(',')
      let html = createOptHtml(_option.lineLevel, value[0])
  
      layer.open({
        type: 1,
        title: '选择等值线值，并确认',
        content: `
          <select class="wm-layer-select val">${html}</select>
        `,
        btn: ['确认', '取消'],
        yes: function(index, layero){
          let val =  layero.find('.wm-layer-select.val').val();
          l.set('value', val + ',')
          
          layer.close(index);
          interaction.callback && interaction.callback()
        }
      });
    }else if(type == 'delmakePoint'){//删除标记
      layer.confirm('确定删除该标记吗？', {
        btn: ['确定','取消'] //按钮
      }, function(index){
        //删除点
        let olay = context.mapLayer.makePointLayer
        olay && olay.getSource().removeFeature(f)
        interaction.callback && interaction.callback()
  
        layer.close(index);
      });
    }else if(type == 'editmakeval'){//修改标记值
      let value = f.get('value')
      //prompt层
      layer.prompt({
        title: '标记值', 
        value: value || '',
      }, function(text, index){
        // layer.msg('数值不符合规范！', {icon: 0})
        f.set('value', text)
        
        layer.close(index);
        interaction.callback && interaction.callback()
      });
    }else if(type == 'addmakePoint'){//添加标记
      let coordinate = $(this).attr('coordinate')
      coordinate = coordinate.split(',').map(Number)
      layer.prompt({
        title: '输入标记值', 
        value: '',
      }, function(text, index){
        //compont.warningMsg('数值不符合规范！', 3000);
        // layer.msg('数值不符合规范！', {icon: 0})
        let fs = interaction.makeFeature({
          geometry: new ol.geom.Point(coordinate),
          value: text
        })
        let olay = context.mapLayer.makePointLayer
        olay && olay.getSource().addFeature(fs)
        //结束操作的回调
        interaction.callback && interaction.callback()
        layer.close(index);
      })
    }else if(type == 'addpoint'){//添加控制点
      let coordinate = $(this).attr('coordinate')
      coordinate = coordinate.split(',').map(Number)
      addKZDPoint(coordinate, interaction)
      //结束操作的回调
      interaction.callback && interaction.callback()
    }else{
      //return false;
    }
    
    context.$contextmenu.hide()
    context.activeF = undefined
  })
}

//控制点不一定都准确的在线上
function addKZDPoint(coordinate, interaction){
  let line = interaction.activeLine
  let geometrys = line.getGeometry()
  let coors = geometrys.getCoordinates()
  let csp = (line.get('line') || geometrys.cspline(_option.lineOption)).getCoordinates();
  let minC = getMinDist(csp, coordinate)
  let pindex = 0
  coors.some((item, index) => {
    //console.log(cstr.indexOf(JSON.stringify(item)))
    let res = getMinDist(csp, item, pindex)
    if(res){
      if(res.index >= minC.index){
        coors.splice(index, 0, coordinate)
        geometrys.setCoordinates(coors)
        interaction.updataPointSouce(coors)
        return true
      }

      pindex = res.index > 0 ? (res.index - 1) : 0
    }
  })
}
function getMinDist(csp, point, oindex){
  let minPoint, distance = Infinity, d, index;
  for(let i = oindex || 0; i < csp.length; i++){
    d = tools.getDistance(csp[i], point);
    if(d < distance){
      minPoint = csp[i]
      distance = d
      index = i

      if(d === 0)break;
    }
  }

  return index !== undefined ? {
    index,
    point: minPoint,
    dist: distance
  } : null
}
//控制点的线上的计算方法
function addKZDPoint2(coordinate){
  let line = interaction.activeLine
  let geometrys = line.getGeometry()
  let coors = geometrys.getCoordinates()
  let csp = (line.get('line') || geometrys.cspline(_option.lineOption)).getCoordinates();
  let minPoint = csp[0], distance = tools.getDistance(minPoint, coordinate), d;
  for(let i = 1; i < csp.length; i++){
    d = tools.getDistance(csp[i], coordinate);
    if(d < distance){
      minPoint = csp[i]
      distance = d
    }
  }
  let index = 0;
  csp.some(item => {
    if(item[0] == coors[index][0] && item[1] == coors[index][1]){
      index++
    }
    return item == minPoint
  })

  if(index){
    coors.splice(index, 0, coordinate)
    geometrys.setCoordinates(coors)
    interaction.updataPointSouce(coors)
  }
}

/* 事件 */
function getFeatureAtPixel(map, pixel, _option){
  return map.forEachFeatureAtPixel(pixel, function (feature) {return feature;}, {
    layerFilter: function(layer){
      let type = layer.get('type');
      return [_option.lineKey, _option.pointKey, _option.makeKey].indexOf(type) >= 0
    },
    hitTolerance: 5
  });
}
function addEvent(map, context){
  let eventbus = context.eventbus
  let _option = context._option
  let interaction = context.interaction

  let clickTime, clickCount = 0;
  eventbus.click.push(function(feature, type, e){
    type == 'DZX' && feature.get('errline') && feature.set('errline', false)

    if(type == _option.pointKey){
      _option.activeKZDIndex = feature.get('index');
      feature.changed()
      return;
    }else{
      _option.activeKZDIndex = null
    }
    if(interaction.AddLineState){//绘制状态
      return
    }
  
    interaction.setTranslateActive(type == _option.lineKey || type == _option.makeKey)
  
    if (type == _option.lineKey) {
      if(interaction.activeLine !== feature){
        clickCount = 1
        interaction.clickType = ''
      }else{
        clickCount++;
      }
      
      clickTime && clearTimeout(clickTime)
      clickTime = setTimeout(function(){
        _option.clear()
  
        clickTime = null;
        interaction.clickType = (clickCount % 2) && (interaction.clickType != 'singleclick') ? 'singleclick' : 'dblclick'
        clickCount = 0
  
        //opt.Modifyable = true
        interaction.activeLine = feature
  
        interaction.updataPointSouce()
  
        //初始场返回的数据基本都是逆时针
  
        _option._features.push(feature)
        feature.changed()
        interaction.setModifyActive(true)
      }, 250)
    }else {
      _option.clear()
      clickCount = 0
    }
  })
  
  map.on('click', function (e) {
    if(interaction.splitState || interaction.transformState || interaction.offsetState)return;
  
    let feature = getFeatureAtPixel(this, e.pixel, _option);
    let type = feature ? feature.get('type') : undefined
    //console.log(feature,type)
  
    context.$contextmenu.hide()
    context.activeF = undefined
  
    eventbus.click.forEach(fn => {
      fn && fn.call(this, feature, type, e)
    })
  });
  map.on('dblclick', function (e) {
    //console.log(e)
    e.stopPropagation()
    e.preventDefault()
  })
  
  eventbus.pointermove.push(function(feature, type, e){
    $(map.viewport_).css('cursor', ~[_option.lineKey, _option.pointKey, _option.makeKey].indexOf(type) ? 'pointer' : '')
  })
  map.on('pointermove',function (e) {
    let feature = getFeatureAtPixel(this, e.pixel, _option);
    let type = feature ? feature.get('type') : undefined
  
    eventbus.pointermove.forEach(fn => {
      fn && fn.call(this, feature, type, e)
    })
  })


  //右键事件
  $(map.viewport_).on('contextmenu', function (event) {
    //console.log(event)
    let feature = getFeatureAtPixel(map, [event.offsetX, event.offsetY], _option);
    let type = feature ? feature.get('type') : undefined;

    context.$contextmenu.hide()
    context.activeF = null

    //右键取消裁剪、偏移、变形
    interaction.splitState = interaction.transformState = interaction.offsetState = false

    if(interaction.AddLineState){//绘制状态
      //结束绘制
      interaction.addPoint.length > 1 && (interaction.AddLineState = false)
    }else {
      let html = '', h = 6;
      if (~[_option.lineKey, _option.pointKey, _option.makeKey].indexOf(type)){
        if((type == _option.lineKey) && (interaction.activeLine === feature) && (interaction.clickType == 'dblclick')){
          let c = map.getCoordinateFromPixel([event.offsetX, event.offsetY])
          html += '<li type="addpoint" coordinate="'+c+'">添加控制点</li>'
          h += 26
        }

        //可以删除控制点，等值线肯定是激活状态，等值线点数多于2个才可以删除
        if(type == _option.pointKey && interaction.activeLine.getGeometry().getCoordinates().length > 2){
          html += '<li type="delpoint">删除控制点</li>'
          h += 26
        }

        if(type == _option.makeKey){
          html += '<li type="delmakePoint">删除标记</li><li type="editmakeval">修改标记值</li>'
          h += 26 * 2
        }

        if(type == _option.lineKey || type == _option.pointKey){
          html += '<li type="delline">删除等值线</li><li type="editval">修改等值线值</li>'
          h += 26 * 2
        }

        context.activeF = feature;
      }else{
        return event.returnValue = false;
      }

      let top = event.offsetY
      if(top > $('body').height() - h){
        top -= h
      }
      let left = event.offsetX
      if(left > $('body').width() - 120){
        left -= 120
      }
      context.$contextmenu.html(html).css({
        top: top,
        left: left
      })[html ? 'fadeIn' : 'fadeOut'](300);
    }
    return event.returnValue = false
  });
}

//键盘事件
function addEvent2(context){
  let mHistory = context.mHistory
  let interaction = context.interaction
  let _option = context._option
  //键盘事件
  let copyThan, copeStep = 0;
  document.addEventListener('keydown', function(event){
    //console.log(event.keyCode)
    let l = interaction.activeLine;
    if(event.ctrlKey && 90 == event.keyCode){//ctrl + z  撤销
      mHistory.back()
    }else if(event.ctrlKey && 89 == event.keyCode){//ctrl + y  恢复
      mHistory.forward()
    }else if(8 == event.keyCode || 46 == event.keyCode){//删除
      if(l){//是等值线 或 控制点
        let index = parseInt(_option.activeKZDIndex)
        if(!isNaN(index)){//是控制点
          //delpoint(i, l);
          dellinepoint2(index, l, interaction)

          let cs = l.getGeometry().getCoordinates()
          let issame = tools.HeadTailSame(cs)

          //backspace 8 顺时针; delete 46 逆时针;
          //线的方向：小于0 顺时针 大于0 逆时针
          let wise = tools.isClockwise(cs), step = 0
          let pleng = cs.length

          if(wise > 0){ //线是逆时针
            if(46 == event.keyCode){
              step = index == pleng ? 1 : 0
            }else if(8 == event.keyCode){ ///11111
              //step = index ? 1 : 0
              step = index ? (index == pleng && issame) ? 2 : 1 : 0
            }
          }else{ //线是顺时针
            if(46 == event.keyCode){ ///11111
              //step = index ? 1 : 0
              step = index ? (index == pleng && issame) ? 2 : 1 : 0
            }else if(8 == event.keyCode){
              step = index == pleng ? 1 : 0
            }
          }

          let ai = _option.activeKZDIndex - step
          
          if(issame && !ai){
            _option.activeKZDIndex = cs.length - 1
          }else{
            _option.activeKZDIndex = ai < 0 ? 0 : ai >= cs.length ? (cs.length - 1) : ai
          }

          interaction.updataPointSouce()
        }else if(interaction.clickType == 'singleclick'){//是等值线
          delline(l, context)
          interaction.activeLine = null
        }
      }else if(l = interaction.activePoint){ //是标记
        delmake(l, context.mapLayer, interaction)
        interaction.activePoint = null
        interaction.iSelect.getFeatures().clear()
        //interaction.unselectOffset(olMap)
      }else{
        //禁止360浏览器的回退事件
        if(!$('input[type="text"]:focus,input[type="password"]:focus,textarea:focus').length){
          event.preventDefault()
          return event.returnValue = false
        }
      }
    }else if(event.ctrlKey && 67 == event.keyCode){//ctrl + c  复制
      copyThan = l
      copeStep = 0
    }else if(event.ctrlKey && 86 == event.keyCode){//ctrl + v  粘贴
      if(!!copyThan){
        copeStep += 50000
        let f = copyThan.clone();
        f.set('id', ++interaction.lineCount)
        let geo = f.getGeometry();
        geo.translate(copeStep, 0);

        interaction.activeLine = f
        context.mapLayer.lineLayer.getSource().addFeature(f);

        interaction.updataPointSouce( geo.getCoordinates() )
        interaction.callback && interaction.callback();
      }
    }else{
      //l = l || interaction.activePoint
      if(!!l){
        let step = 2000;
        let geo = l.getGeometry();
        switch(event.keyCode){
          case 37: geo.translate(-step, 0); break;// ←
          case 38: geo.translate(0, step); break;// ↑
          case 39: geo.translate(step, 0); break;// →
          case 40: geo.translate(0, -step); break;// ↓
          default: return;
        }
        offSetTimeOut(interaction)
        interaction.updataPointSouce( geo.getCoordinates() )
      }
    }
  })
}

function dellinepoint2(index, l, interaction){
  //删除控制点、等值线上的点
  let cs = l.getGeometry().getCoordinates();
  let issame = tools.HeadTailSame(cs);
  if(cs.length < 3 || (cs.length == 3 && issame))return;
  
  cs.splice(index, 1)
  if(issame && (index == 0 || index == cs.length)){
    cs.splice(cs.length - index, 1);
    cs.push(cs[0])
  }
  //更新线上的控制点
  interaction.updataPointSouce(cs)

  l.setGeometry(new ol.geom.LineString(cs))
  interaction.callback && interaction.callback()
}

function delline(l, context){
  //清除点
  context._option._pFeatures.clear()
  //mapLayer.linePointLayer.getSource().clear()
  //清除线
  let layer = context.mapLayer.lineLayer
  layer && layer.getSource().removeFeature(l)
  context._option._features.clear()
  context.interaction.callback && context.interaction.callback()
}

function delmake(rain, mapLayer, interaction){
  mapLayer.makePointLayer && mapLayer.makePointLayer.getSource().removeFeature(rain);
  interaction.callback && interaction.callback()
}

//键盘控制线移动，节流
let offSetTime;
//键盘控制线移动，防抖
function offSetTimeOut(interaction){
  offSetTime && clearTimeout(offSetTime);
  offSetTime = setTimeout(_ => {
    interaction.callback && interaction.callback();
    offSetTime = null
  }, 1000)
}