'use strict';
//地图交互

export default function Interaction(){ }

//定义地图交互
let interaction = Interaction.prototype = Object.create(null);

//定义绘制等值线
Object.assign(interaction, {
    initDrawLine: function(){
        this.lineCount = 0
        this.addPoint = [] //记录点数，用于判断至少两点，才成线
        this.linevalue = 0
        this.activeLine = null
        this.drawLineStatus = false
        this.draw = null
    },
    start: function(map, value){
        this.setActive(false);
        //处于绘制状态时，不能再次绘制
        if(this.draw && this.draw.getActive())return;
        this.lineCount++;
        this.addPoint = [];
        this.linevalue = value || this._option.dzxValue;

		if(this.draw){
			map.removeInteraction(this.draw);
		}

        this.drawLineStatus = true

        let source = new ol.source.Vector({});

        this.draw = new ol.interaction.Draw({
            stopClick: true,
            clickTolerance: 1000, //1000是为了解决拖拽移动画线画不出来的问题，现在画点 0
            source: source, //绘制层数据源
            style: this._option.styles.linePoint,
            type: "Point"//"LineString"//
        });
        let prePx;
        this.draw.on("drawstart", event => { //drawend
            //console.log(event)
            if(event.event.pointerEvent.button == 2)return;

            let coors = event.target.sketchCoords_
            let px = event.target.downPx_
            if(prePx && px){
                let distance = Math.sqrt( Math.pow(prePx[0] - px[0], 2) + Math.pow(prePx[1] - px[1], 2), 2)
                if(distance < 5)return false;
            }

            prePx = px
	    	
            this.addPoint.push(coors)
            this.drawing(this.addPoint);

            return false
        })
        map.addInteraction(this.draw);
    },
    drawing: function(coors){
        //清除等值线
        setTimeout(() => {
            if(!this.drawLineStatus)return;
        	//最后一次的右键结束事件所生成的点，不参与
	    	//console.log(this.AddLineState)
	    	if(!this.AddLineState && coors.length > 2){
                //console.log(this.activeLine)
                let value = this.linevalue.indexOf(',') > 0 ? this.linevalue : (this.linevalue + ',1')
				this.activeLine.set('value', value)
				return;
	    	}
	    	
	    	//删除当前在画的等值线,下面在添加回来
	    	this.dzxSource.getFeatures().some(item => {
	            if(item.get('id') == this.lineCount){
	            	this.dzxSource.removeFeature(item);
					return true;
	            }
	        });
            
            this.updataPointSouce(coors);
            //this.setPointSouce(coors);
            //coors = B_Spline_multi_points_Close_or_not_close(coors, 5,0.01);
            this.activeLine = this.lineFeature({
            	coors: coors,
                value: this.linevalue,
                type: this._option.lineKey
            });
            this.dzxSource.addFeature(this.activeLine);
            this._option._features.clear()
            this._option._features.push(this.activeLine)
            //this.activeLine.change()
        })
    },
    end: function(value) {
        if(!this.draw)return;
        this.draw.setActive(false);
        let fs = this.addPoint
        
        if(fs.length < 2){
            if(this.activeLine){
                this.dzxSource.removeFeature(this.activeLine)
                this._option._pFeatures.clear()
            }
        	return
        }else if(fs.length > 2){
        	//最后一次的右键结束事件所生成的点，不参与
            fs.pop()
        }

        //监测首位是否闭合
        fs.length > 2 && this.testPolygon(this.activeLine)
	    
        //该线数值
        value = value || this._option.dzxValue
        this.linevalue = value.indexOf(',') > 0 ? value : (value + ',')
        //console.log(this.value)
        	
        this.activeLine.set('value', this.linevalue)
		
		this.setActive(true);

		//结束操作的回调
		this.callback && setTimeout(this.callback)
    },
    lineFeature: function(opt){
    	let coors = opt.coors
        let value = opt.value
        let type = opt.type || this._option.lineKey
    	return new ol.Feature({
            geometry: new ol.geom[opt.featureType || 'LineString'](coors),
            type: type,
            id: this.lineCount,
            value: value
        });
    },
    updataPointSouce: function(cs){
        //console.log('updataPointSouce')
        if(this.clickType == 'singleclick' && !this.AddLineState)return;

        cs = cs || this.activeLine.getGeometry().getCoordinates();
        this._option._pFeatures.clear()
        for(let i = 0; i < cs.length; i++){
            this._option._pFeatures.push(new ol.Feature({
                type: this._option.pointKey,
                index: i, //作为删除依据的下标
                geometry: new ol.geom.Point(cs[i])
            }))
        }
    },
    setDrawActive: function(active){
        this.draw && this.draw.setActive(active);//激活修改要素控件
    }
})

//定义绘制标记
Object.assign(interaction, {
    initDrawMake: function(){
        this.drawMakeed = false
    },
    startDrawMake: function(map){
        this.setActive(false);
        //处于绘制状态时，不能再次绘制
        if(this.drawMake && this.drawMake.getActive())return;
        this.drawMakeed = false

        let source = new ol.source.Vector({});
        this.drawMake = new ol.interaction.Draw({
            source: source, //绘制层数据源
            type: "Point"//"LineString"//
        });
        this.drawMake.on("drawend", event => {
            //console.log(event)
            this.drawMake.setActive(false);
            this.drawMakeed = true
            this.AddMakeState = false
        })
        map.addInteraction(this.drawMake);
    },
    endDrawMake: function(value) {
        if(!this.drawMake)return;
        this.drawMake.setActive(false);
        let fs = this.drawMake.source_.getFeatures();
        //console.log(fs)
        if(!fs.length)return;

	    fs = this.makeFeature({
            geometry: fs[0].getGeometry(),
            value: value
        })

        this.mapLayer.makePointLayer && this.mapLayer.makePointLayer.getSource().addFeature(fs)
		
		//结束操作的回调
		this.callback && this.callback()
    },
    makeFeature: function(opt){
        let value = opt.value
        //[opt.type || 'Point']
        let geometry = opt.geometry ? opt.geometry : new ol.geom.Point(opt.coors)
        return new ol.Feature({
            geometry: geometry,
            type: this._option.makeKey,
            value: value + ''
        })
    },
    setdrawMakeActive: function(active){
        this.drawMake.setActive(active);//激活修改要素控件
    }
});

//标记的交互，选中状态
Object.assign(interaction, {
    initSelect: function(map){
        let that = this
        this.activePoint = undefined
        this.iSelect = new ol.interaction.Select({
            condition: ol.events.condition.click, //ol.events.condition.singleClick,//设置鼠标如何选取要素
            style: function(f) {
                let geometrys = f.getGeometry()
                let value = f.get('value')
                let styles = []
          
                if(that._option.showMakePoint){
                  styles.push(
                    new ol.style.Style({
                      image: that._option.styles.makePointActive,
                      geometry: geometrys//.clone()
                    })
                  )
                }
                
                styles.push(
                  new ol.style.Style({
                    text: new ol.style.Text(Object.assign(that._option.styles.makeValueActive, {
                      text: value + ''
                    })),
                    geometry: geometrys//.clone()
                  })
                )
          
                return styles
            },
            // 关键： 设置过了条件，可以用feature来写过滤，也可以用layer来写过滤
            filter: function(feature, lay){
                return feature.get("type") == that._option.makeKey;
            }
        });
        this.iSelect.on('select', (event) => {
            //console.log(event.selected, this.iSelect)
            this.activePoint = event.selected[0]
        })
        map.addInteraction(this.iSelect);
    },
    setSelectActive: function (active) {
        this.iSelect && this.iSelect.setActive(active);//激活修改要素控件
    }
});

//定义修改几何图形功能控件
Object.assign(interaction, {
    initModify: function (map) {
        //初始化一个交互编辑控件，并添加到地图容器中
        let modify = this.modify = new ol.interaction.Modify({
            features: this._option._pFeatures,
            style: new ol.style.Style({
                image: new ol.style.Circle({
                    fill: new ol.style.Fill({
                        color: '#ffcc33'
                    }),
                    stroke: new ol.style.Stroke({
                        color: 'rgba(255, 0, 0, 1)',
                        width: 1
                    }),
                    radius: 3
                })
            })
        });
        map.addInteraction(modify);
		
        /* modify.on("modifystart", _ => {
            console.log(_)
        	//this.state = 'modifystart' //开始修改
            console.log("modifystart")
        }); */
        modify.on("modifying", e => {
            //console.log(e)
            let coors = e.features.array_.map(function (item) {
                return item.getGeometry().getCoordinates()
            })

            this.activeLine.getGeometry().setCoordinates(coors)

            console.log("modifying")
        });
        modify.on("modifyend", e => {
            if(e.mapBrowserEvent.type == "singleclick")return;
            //console.log(e)
        	//console.log(modify)
        	//this.state = 'modifyend' //修改结束
            console.log("modifyend")
            //监测首位是否闭合
            this.testPolygon(this.activeLine)
            //结束操作的回调
			this.callback && this.callback()
        });
        
        this.setModifyActive(false);
    },
    setModifyActive: function (active) {
        this.modify && this.modify.setActive(active);//激活修改要素控件
    }
})

//定义切割线功能控件
Object.assign(interaction, {
    initSplit: function (map) {
        let split = this.split = new ol.interaction.Split({
            sources: this.dzxSource
        })
        map.addInteraction(split)
        let that = this
        split.on("beforesplit", function(e){	
            //console.log(e)
            let feature = e.features[0]
            that.lineCount++;
            feature.set('id', that.lineCount)
        });
        split.on("aftersplit", (e) => {	
            //that.setSplitActive(false)
            that.cancelState && that.cancelState('splitState')
            that.callback && that.callback()
        });
        
        this.setSplitActive(false);
    },
    setSplitActive: function (active) {
        this.split && this.split.setActive(active);//激活修改要素控件
    }
})

//定义转换交互
Object.assign(interaction, {
    initTransform: function (map){
        let that = this
        let transform = this.transform = new ol.interaction.Transform ({	
            addCondition: ol.events.condition.shiftKeyOnly,
            hitTolerance: 2,
            scale: true, //启用缩放，四角拉伸
            stretch: true, //启用拉伸，四边拉伸
            rotate: true, //启用旋转
            translate: true, //启用平移
            translateFeature: false, //点击Feature时平移
            //force keepAspectRatio（默认使用Shift）:
            //keepAspectRatio: false ? ol.events.condition.always : undefined,
            keepAspectRatio: undefined,
            // filter: function(f,l) { return f.getGeometry().getType()==='Polygon'; },
            // layers: [vector],
            filter: function(feature, layer){
                //console.log(feature, layer)
                let type = feature.get('type')
                return type == that._option.lineKey || type == that._option.makeKey
            }
        });
		map.addInteraction(transform);
        transform.setDefaultStyle();
        // Refresh
        transform.set('translate', transform.get('translate'));

        transform.on(['rotateend', 'translateend', 'scaleend'], (e) => { 
            this.callback && this.callback()
        });
        this.setTransformActive(false);
    },
    setTransformActive: function (active) {
        this.transform && this.transform.setActive(active);//激活修改要素控件
    }
})

//定义转换交互 2
Object.assign(interaction, {
    initTranslate: function (map){
        let that = this;

        //let isKZD = false
        var translate = this.translate = new ol.interaction.Offset({
            //duplicate: false,
			translate: true,
            sourceFn: function(current){
                return that.mapLayer[current.geomType === 'LineString' ? 'lineLayer' : 'makePointLayer'].getSource()
            },
            filter: function(feature, layer){
                //console.log(feature, layer)
                let type = feature.get('type')
                return (feature === that.activeLine && that.clickType == 'singleclick') || (type == that._option.makeKey && feature === that.activePoint)
            }
        });
		map.addInteraction(translate);

        let startCoordinate;
        translate.on('offsetstart', function(e) {
            //console.log('offsetstart')
            startCoordinate = e.coordinate
            if(e.duplicate){
                if(e.current.geomType === 'LineString'){
                    that.lineCount++;
                    e.feature.set('id', that.lineCount)
                }
            }else{
                that._option._pFeatures.clear()
            }
		});
		translate.on('offsetend', function(e) {
            //console.log('offsetend')
            if(that.activeLine && e.feature === that.activeLine){
                that.updataPointSouce()
            }
            if(e.coordinate.join(',') != startCoordinate.join(',')){
                startCoordinate = null
                that.callback && that.callback()
            }
        });
        this.setTranslateActive(false);
    },
    setTranslateActive: function (active) {
        this.translate && this.translate.setActive(active);//激活修改要素控件
    }
})

//定义偏移交互
Object.assign(interaction, {
    initOffset: function (map){
        let that = this;
        let offset = this.offset = new ol.interaction.Offset({
            sourceFn: function(current){
                return that.mapLayer[current.geomType === 'LineString' ? 'lineLayer' : 'makePointLayer'].getSource()
            },
            filter: function(feature, layer){
                //console.log(feature, layer)
                let type = feature.get('type')
                return type == that._option.lineKey || type == that._option.makeKey
            }
        });
		map.addInteraction(offset);

        offset.on('offsetstart', function(e) {
			if(e.duplicate && e.current.geomType === 'LineString'){
                that.lineCount++;
                e.feature.set('id', that.lineCount)
            }
		});
		offset.on('offsetend', (e) => {
			this.callback && this.callback()
        });
        this.setOffsetActive(false);
    },
    setOffsetActive: function (active) {
        this.offset && this.offset.setActive(active);//激活修改要素控件
    }
})

//一些其他属性
Object.assign(interaction, {
    init: function (_option, mapLayer, cb) {
        this._option = _option
        this.mapLayer = mapLayer
        this.callback = cb

        let map = _option.map

        this.dzxSource = mapLayer.lineLayer.getSource();

        this.initDrawLine()
        this.initDrawMake()
        _option.showMake && this.initSelect(map)
        this.initModify(map)
        this.initSplit(map)
        this.initTransform(map)
        this.initTranslate(map)
        this.initOffset(map)
        
    },
    setActive: function (active) {
        this.setModifyActive(active);//激活修改要素控件
    },
    testPolygon: function(f){
        //检测线是否连成面
        //console.log(f)
        let geo = f.getGeometry()
        let cood = geo.getCoordinates()
        if(cood.length < 3)return;
        let fcoord = geo.getFirstCoordinate();
        let lcoord = geo.getLastCoordinate();
        let fp = this._option.map.getPixelFromCoordinate(fcoord);
        let lp = this._option.map.getPixelFromCoordinate(lcoord);
        let d = Math.sqrt( Math.pow(fp[0] - lp[0], 2) + Math.pow(fp[1] - lp[1], 2) )
        //console.log(d)
        if(d < 40){ // 25  40
            cood.pop()
            cood.push(fcoord)
            //f.setGeometry(new ol.geom.Polygon([cood]))
            geo.setCoordinates(cood)

            if(f == this.activeLine){
                this.updataPointSouce()
            }
        }
    }
})