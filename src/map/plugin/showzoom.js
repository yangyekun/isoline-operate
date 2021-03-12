'use strict';

 /* 分级显示 */
 function FeatureZoomVisible(feature) {
  var currentZoom =  ol.activeView.getZoom();
  if (currentZoom == undefined)
      return true;
  var featureZoom = feature.showZoom;
  if (featureZoom > currentZoom)
      return true;
  else
      return false
}
ol.renderer.vector.renderFeature_ = function(replayGroup, feature, style, squaredTolerance) {
  if(FeatureZoomVisible(feature))return;
  var geometry = style.getGeometryFunction()(feature);
  if (!geometry)
      return;
  var simplifiedGeometry = geometry.getSimplifiedGeometry(squaredTolerance);
  var geometryRenderer = ol.renderer.vector.GEOMETRY_RENDERERS_[simplifiedGeometry.getType()];
  geometryRenderer(replayGroup, simplifiedGeometry, style, feature)
}