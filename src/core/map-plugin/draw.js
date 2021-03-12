'use strict';

ol.interaction.Draw.prototype.startDrawing_ = function(event) {
  var start = event.coordinate;
  this.finishCoordinate_ = start;
  if (this.mode_ === ol.interaction.Draw.Mode.POINT)
      this.sketchCoords_ = start.slice();
  else if (this.mode_ === ol.interaction.Draw.Mode.POLYGON) {
      this.sketchCoords_ = [[start.slice(), start.slice()]];
      this.sketchLineCoords_ = this.sketchCoords_[0]
  } else {
      this.sketchCoords_ = [start.slice(), start.slice()];
      if (this.mode_ === ol.interaction.Draw.Mode.CIRCLE)
          this.sketchLineCoords_ = this.sketchCoords_
  }
  if (this.sketchLineCoords_)
      this.sketchLine_ = new ol.Feature(new ol.geom.LineString(this.sketchLineCoords_));
  var geometry = this.geometryFunction_(this.sketchCoords_);
  ol.DEBUG && console.assert(geometry !== undefined, "geometry should be defined");
  this.sketchFeature_ = new ol.Feature;
  if (this.geometryName_)
      this.sketchFeature_.setGeometryName(this.geometryName_);
  this.sketchFeature_.setGeometry(geometry);
  this.updateSketchFeatures_();
  var e = new ol.interaction.Draw.Event(ol.interaction.Draw.EventType.DRAWSTART,this.sketchFeature_)
  e.event = event
  this.dispatchEvent(e)
}
