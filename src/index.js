'use strict';

import './core/map-plugin'
import "./lib/isoline-operate/index.scss"

import Interaction from './core/interaction'
import MyHistory from './core/util/history'
import Eventbus from './core/util/eventbus'

import initLayer from './core/layer'
import createEle from "./core/edit";
import getOption from './core/option'

import tools from './core/util/tools'
import { getIsoline, getMakePoint } from './core/util/simplify'

export default class IsolineOperate {
	constructor (opt){
		if(!(opt.map instanceof ol.Map)){
			throw new Error('map参数错误：必须是一个ol.Map的实例!')
		}
		let _option = getOption()
		//Object.assign(_option, opt)
		merge(_option, opt)

		_option.lineLevel = _option.lineLevel || ['0','10','25','50','100','250','400']
		_option.dzxValue = _option.lineLevel[0]

		this._option = _option

		//历史记录 后退 恢复
		let mHistory = this.mHistory = new MyHistory()
		//初始化事件通道
		this.eventbus = new Eventbus()

		//初始化交互类
		let interaction = this.interaction = new Interaction() 

		//初始化图层
		let mapLayer = this.mapLayer = initLayer(_option, this) //layer: 需要 option 及 interaction

		_option.clear = function(){
			_option._features.clear();
			_option._pFeatures.clear();
			if(interaction.activeLine){
				interaction.activeLine.changed()
				interaction.activeLine = null
			}
		}

		//operation 操作后的回调函数
		interaction.init(_option, mapLayer, function operation(){
			console.log('操作完成')
			let data = getDataByLayer(_option, mapLayer, false)
			//console.log(data)
			mHistory.push(data)
		})

		createEle(_option.el, this)

		this.setIsolineData(_option.line, _option.makeData)
	}

	//获取数据
	getData(){
		return getDataByLayer(this._option, this.mapLayer, true)
	}

	//等值线转数据
	getFormatData(){
		let data = getDataByLayer(this._option, this.mapLayer, true)

		let result = Object.create(null)
		result.isoline = formatLineData(data.isoline, this._option)

		if(this._option.showMake){
			result.make = formatMakeData(data.make, this._option)
		}

		return result
	}

	//传入线数据
	setIsolineData(line, make){
		let _option = this._option
		let data = {
			isoline: getIsoline(line, _option.lineOption, function(coors, value){
				coors = coors.map(item => tools.bounds(item, 'EPSG:4326', _option.projection))
				return {
					points: coors,
					type: "LineString",
					value: value,
					projection: _option.projection
				}
			}),
			make: getMakePoint(make, function(coors, value){
				coors = tools.bounds(coors, 'EPSG:4326', _option.projection)
				return {
					points: coors,
					type: "Point",
					value: value,
					projection: _option.projection
				}
			})
		}
		this.evalLayer(data)
		this.mHistory.clear(data)
	}

	evalLayer(data){
		console.log('evalLayer')
		this._option.clear()
		data = data || {};
		let interaction = this.interaction
		let lineFeature = (data.isoline || []).map(item => {
			interaction.lineCount++
			return interaction.lineFeature({
				coors: item.points,
				//value: item.value.indexOf(',') > 0 ? item.value : (item.value + ',1'),
				value: item.value.indexOf(',') > 0 ? item.value : (item.value + ','),
				featureType: item.type,
				type: this._option.lineKey
			})
		});
		let makePointFeatures = (data.make || []).map(function(item){
			interaction.lineCount++
			return interaction.makeFeature({
				value: item.value,
				coors: item.points,
				featureType: item.type
			})
		});
	
		let mapLayer = this.mapLayer
		let layer = mapLayer.lineLayer, source
		//console.log(lineFeature, layer)
		if(layer){
			source = layer.getSource()
			source.clear()
			source.addFeatures(lineFeature)
		}
		layer = mapLayer.makePointLayer
		if(layer){
			source = layer.getSource()
			source.clear()
			source.addFeatures(makePointFeatures)
		}
	}
}


// ------------------

function getDataByLayer(_option, mapLayer, getline){
	let data = Object.create(null)
  let fs = mapLayer.lineLayer.getSource().getFeatures()
	data.isoline = getMData(fs, _option, getline)

  if(_option.showMake && mapLayer.makePointLayer){
    fs = mapLayer.makePointLayer.getSource().getFeatures()
    data.make = getMData(fs, _option)
	}
	
	return data
}

function getMData(fs, _option, getline){
	return fs.map(function(f){
		let geo = f.getGeometry()
		let data = {
			feature: f,
			points: geo.getCoordinates(),
			value: f.get('value'),
			type: geo.getType(),
			projection: _option.projection
		}
		if(getline){
			data.line = (f.get('line') || geo.cspline(_option.lineOption)).getCoordinates()
		}
		return data
	}).filter(item => item.points.length > 1)
}


function formatLineData(data, _option){
	if(!data)return '';
  data = data.map(item=>{
    let csp = item.line || item.points;
    let str = csp.map(citem=>{
      return tools.bounds(citem, _option.projection, 'EPSG:4326').map(_item=>_item.toFixed(5)).join(',')
    }).join(':')
    return str + ':a,' + item.value
  }).join('|');
  return data
}
function formatMakeData(data, _option){
	if(!data)return '';
  data = data.map(item=>{
    let str = tools.bounds(item.points, _option.projection, 'EPSG:4326').map(_item=>_item.toFixed(5)).join(',')
    return str + ':a,' + item.value
  }).join('|');
  return data
}

// --------
function isObject (obj) {
	return Object.prototype.toString.call(obj) === '[object Object]'
}
function merge (target, ...arg) {
	arg.forEach(obj => {
		Object.keys(obj).forEach(key => {
			const srcVal = obj[key]
			if(key == 'styles'){
				return Object.assign(target.styles, srcVal)
			}
			if (isObject(srcVal) && isObject(target[key])) {
				target[key] = merge(target[key], srcVal)
			} else {
				target[key] = srcVal
			}
		})
	})
	return target
}