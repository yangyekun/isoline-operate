'use strict';

import mapLayer from './util/layerConfig'
import tools from '@/core/util/tools'

let Explorer = tools.getExplorerInfo()
if(Explorer.type == 'IE' || Explorer.type == 'Edge'){
    if(Explorer.type == 'IE' && Explorer.version < 10){
        layer.alert('您的浏览器版本过低，请升级或切换浏览器', {icon: 2});
    }else{
        layer.alert('为了更好的系统体检，建议切换谷歌浏览器或360极速模式', {icon: 2})
    }
}

const waterMap = {
	version: "4.1.0",
    author: "hfhan",
    company: "安徽沃特水务科技有限公司",
    copyright: '长江水利委员会气象处',
	href: 'http://ahwater.net',
	name: "沃特水务降水预报软件",
    info: "沃特公司长期致力于水利自动化、信息化领域的技术研发、产品研发、软件开发、系统集成和咨询服务，对中国的水利信息化建设有着深刻的理解和丰富的经验。",
}

const myMap = {
    mapData: {
        olMapStartZoom : 4.8,
        olMapMaxZoom : 16,
        olMapMinZoom : 5,
        startProjection : "EPSG:3857"
    },
	mapLayer : mapLayer,
    initMap: function(target, cb, nofoot){//初始化
        let $target = waterMap.mapBox = $('#' + target);

        let view = this.view = new ol.View({
            projection: myMap.mapData.startProjection,
            //extent: extent,
            zoom: myMap.mapData.olMapStartZoom, //地图初始显示级别
            minZoom: myMap.mapData.olMapMinZoom, //最小级别
            maxZoom: myMap.mapData.olMapMaxZoom, //最大级别
        });

        nofoot == true || setTimeout(() => {
            let v = 'WaterMap v' + waterMap.version
            $('#logoElement').attr('title', v).prev().attr({
                href: waterMap.href,
                title: waterMap.company
            }).html(v)
            let src = 'http://www.watercloud.top:9096/WaterCloud/product.html',
                title = '沃特云'
            $('.ol-overlaycontainer-stopevent').append(`
                <h1 class='ContactUs'>
                    版权所有：${waterMap.copyright}
                    &nbsp;&nbsp;
                    技术支持：
                    <a href="${waterMap.href}" title="${waterMap.company}" target="_block">${waterMap.company}</a>
                    &nbsp;&nbsp;
                    <a href="${src}" title="${title}" target="_block">${title}</a>
                </h1>
            `)
        });

        let olMap = window.olMap = new ol.Map({
            target: target, //地图容器div的ID
            //地图容器中加载的图层
            layers: mapLayer,
            /*overlayers:[
                mapData.mapOverLayer.popup
            ],*/
            //地图视图设置
            view: view,
            // 在默认控件的基础上，再加上其他内置的控件
            controls: ol.control.defaults({
                zoom: false,
                rotate: false,
                //attribution: false
            }).extend([//地图信息控件,指北针控件,缩放按钮控件
                new ol.control.MousePosition({
                    //coordinateFormat: ol.coordinate.createStringXY(6), //坐标格式，精度
                    coordinateFormat: function(coordinate){
                        let html = true ? ol.coordinate.toStringXY(coordinate, 6) : ol.coordinate.toStringHDMS(coordinate)
                        if(html){
                            html = html + ",  " + view.getZoom().toFixed(1)//Math.ceil()
                        }
                        return html
                    },
                    projection: 'EPSG:4326',//地图投影坐标系（若未设置则输出为默认投影坐标系下的坐标）
                    undefinedHTML: ''//未定义坐标的标记
                }),//鼠标位置控件
                new ol.control.ScaleLine({
                    units: "metric" //设置比例尺单位，degrees、imperial、us、nautical、metric
                })//比例尺控件
            ])
        });

        let w = $target.width()
        let h = $target.height()
        this.updataMap({view, extent: [80, 22, 124, 38], size: [w, h]})

        cb && cb(olMap)
        return olMap
    },
    updataMap(opt){
        let view = opt.view || olMap.getView()

        let extent = opt.extent ? tools.bounds(opt.extent, 'EPSG:4326', myMap.mapData.startProjection) : myMap.mapData.olMapExtent
        myMap.mapData.olMapExtent = extent

        //1、根据 extent 获取 center
        let center = ol.extent.getCenter(extent)
        myMap.mapData.olMapCenter = center

        //console.log(center)
        view.setCenter(center)


        let size = opt.size
        //console.log(size)
        //2、根据extent size 计算  resolution
        let resolution = view.getResolutionForExtent(extent, size)
        //console.log(resolution)
        //3、根据 resolution 获取 zoom
        let zoom = myMap.mapData.olMapStartZoom = view.getZoomForResolution(resolution)
        //console.log(zoom)

        //判断视角有没有锁定
        let angleLocking = view.get('angleLocking')
        if(angleLocking){
            view.setMaxZoom( zoom );
            view.setMinZoom( zoom );
        }

        view.setZoom(zoom)
    }
}

Object.assign(waterMap, myMap)

export default waterMap