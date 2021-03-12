'use strict';

//记录当前view，供后面showzoom等使用
ol.activeView = null
let renderFrame_ = ol.Map.prototype.renderFrame_
ol.Map.prototype.renderFrame_ = function(time){
  ol.activeView = this.getView()
  renderFrame_.call(this, time)
}


import './showzoom'
import './getZoomForResolution'
import './lineDash'
//import './Cluster'