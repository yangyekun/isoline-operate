/* ol-ext */
/* 
  聚合：
  var clusterSource = new ol.source.Cluster({
		distance: 60,
		source: new ol.source.Vector({
				features: features
		}),
		type: 'earlyWarning'
	})
*/

/*
	Copyright (c) 2015 Jean-Marc VIGLINO,
	released under the CeCILL-B license (http://www.cecill.info/).
	ol.layer.AnimatedCluster is a vector layer that animate cluster
*/
/**
 *  A vector layer for animated cluster
 * @constructor 
 * @extends {ol.layer.Vector}
 * @param {olx.layer.AnimatedClusterOptions=} options extend olx.layer.Options
 * 	@param {Number} options.animationDuration animation duration in ms, default is 700ms 
 * 	@param {ol.easingFunction} animationMethod easing method to use, default ol.easing.easeOut
 */
ol.layer.AnimatedCluster = function (opt_options) {
	var options = opt_options || {};
	ol.layer.Vector.call(this, options);
	this.oldcluster = new ol.source.Vector();
	this.clusters = [];
	this.animation = { start: false };
	this.set('animationDuration', typeof (options.animationDuration) == 'number' ? options.animationDuration : 700);
	this.set('animationMethod', options.animationMethod || ol.easing.easeOut);
	// Save cluster before change
	this.getSource().on('change', this.saveCluster.bind(this));
	this.on('change:source', this.changeCluster.bind(this, 'change:source'));
	// Animate the cluster
	this.on('precompose', this.animate.bind(this));
	this.on('postcompose', this.postanimate.bind(this));
};
ol.inherits(ol.layer.AnimatedCluster, ol.layer.Vector);
/** save cluster features before change
* @private
*/
ol.layer.AnimatedCluster.prototype.changeCluster = function () {
	// Save cluster before change
	this.getSource().on('change', this.saveCluster.bind(this));
};
ol.layer.AnimatedCluster.prototype.saveCluster = function () {
	if (this.oldcluster) {
		this.oldcluster.clear();
		if (!this.get('animationDuration')) return;
		var features = this.getSource().getFeatures();
		if (features.length && features[0].get('features')) {
			this.oldcluster.addFeatures(this.clusters);
			this.clusters = features.slice(0);
			this.sourceChanged = true;
		}
	}
};
/** 
* Get the cluster that contains a feature
* @private
*/
ol.layer.AnimatedCluster.prototype.getClusterForFeature = function (f, cluster) {
	for (var j = 0, c; c = cluster[j]; j++) {
		var features = cluster[j].get('features');
		if (features && features.length) {
			for (var k = 0, f2; f2 = features[k]; k++) {
				if (f === f2) {
					return cluster[j];
				}
			}
		}
	}
	return false;
};
/** 
* Stop animation 
* @private 
*/
ol.layer.AnimatedCluster.prototype.stopAnimation = function () {
	this.animation.start = false;
	this.animation.cA = [];
	this.animation.cB = [];
};
/** 
* animate the cluster
* @private
*/
ol.layer.AnimatedCluster.prototype.animate = function (e) {
	var duration = this.get('animationDuration');
	if (!duration) return;
	var resolution = e.frameState.viewState.resolution;
	var a = this.animation;
	var time = e.frameState.time;
	// Start a new animation, if change resolution and source has changed
	//console.log(a.resolution, resolution, this.sourceChanged)
	if (a.resolution != resolution && this.sourceChanged) {
		var extent = e.frameState.extent;
		if (a.resolution < resolution) {
			extent = ol.extent.buffer(extent, 100 * resolution);
			a.cA = this.oldcluster.getFeaturesInExtent(extent);
			a.cB = this.getSource().getFeaturesInExtent(extent);
			a.revers = false;
		}
		else {
			extent = ol.extent.buffer(extent, 100 * resolution);
			a.cA = this.getSource().getFeaturesInExtent(extent);
			a.cB = this.oldcluster.getFeaturesInExtent(extent);
			a.revers = true;
		}
		a.clusters = [];
		for (var i = 0, c0; c0 = a.cA[i]; i++) {
			var f = c0.get('features');
			if (f && f.length) {
				var c = this.getClusterForFeature(f[0], a.cB);
				if (c) a.clusters.push({ f: c0, pt: c.getGeometry().getCoordinates() });
			}
		}
		// Save state
		a.resolution = resolution;
		this.sourceChanged = false;
		// No cluster or too much to animate
		if (!a.clusters.length || a.clusters.length > 1000) {
			this.stopAnimation();
			return;
		}
		// Start animation from now
		time = a.start = (new Date()).getTime();
	}
	// Run animation
	//console.log(a.start)
	if (a.start) {
		var vectorContext = e.vectorContext;
		var d = (time - a.start) / duration;
		// Animation ends
		if (d > 1.0) {
			this.stopAnimation();
			d = 1;
		}
		d = this.get('animationMethod')(d);
		// Animate
		var style = this.getStyle();
		var stylefn = (typeof (style) == 'function') ? style : style.length ? function () { return style; } : function () { return [style]; };
		// Layer opacity
		e.context.save();
		e.context.globalAlpha = this.getOpacity();
		// Retina device
		var ratio = e.frameState.pixelRatio;
		for (var i = 0, c; c = a.clusters[i]; i++) {
			var pt = c.f.getGeometry().getCoordinates();
			var dx = pt[0] - c.pt[0];
			var dy = pt[1] - c.pt[1];
			if (a.revers) {
				pt[0] = c.pt[0] + d * dx;
				pt[1] = c.pt[1] + d * dy;
			}
			else {
				pt[0] = pt[0] - d * dx;
				pt[1] = pt[1] - d * dy;
			}
			// Draw feature
			var st = stylefn(c.f, resolution, true);
			// Preserve pixel ration on retina
			var geo = new ol.geom.Point(pt);
			for (var k = 0, s; s = st[k]; k++) {
				var sc;
				// OL < v4.3 : setImageStyle doesn't check retina
				var imgs = ol.Map.prototype.getFeaturesAtPixel ? false : s.getImage();
				if (imgs) {
					sc = imgs.getScale();
					imgs.setScale(sc * ratio);
				}
				// OL3 > v3.14
				if (vectorContext.setStyle) {
					// If one feature: draw the feature
					if (c.f.get("features").length === 1 && !dx && !dy) {
						vectorContext.drawFeature(c.f.get("features")[0], s);
					}
					// else draw a point
					else {
						vectorContext.setStyle(s);
						vectorContext.drawGeometry(geo);
					}
				}
				// older version
				else {
					vectorContext.setImageStyle(imgs);
					vectorContext.setTextStyle(s.getText());
					vectorContext.drawPointGeometry(geo);
				}
				if (imgs) imgs.setScale(sc);
			}
		}
		e.context.restore();
		// tell OL3 to continue postcompose animation
		e.frameState.animate = true;
		// Prevent layer drawing (clip with null rect)
		e.context.save();
		e.context.beginPath();
		e.context.rect(0, 0, 0, 0);
		e.context.clip();
		this.clip_ = true;
	}
	return;
};
/**  
* remove clipping after the layer is drawn
* @private
*/
ol.layer.AnimatedCluster.prototype.postanimate = function (e) {
	if (this.clip_) {
		e.context.restore();
		this.clip_ = false;
	}
};


/*
Copyright (c) 2015 Jean-Marc VIGLINO, 
released under the CeCILL-B license (http://www.cecill.info/).
ol.interaction.SelectCluster is an interaction for selecting vector features in a cluster.
*/
ol.interaction.SelectCluster = function (options) {
	options = options || {};
	this.pointRadius = options.pointRadius || 12;
	this.circleMaxObjects = options.circleMaxObjects || 10;
	this.maxObjects = options.maxObjects || 60;
	this.spiral = (options.spiral !== false);
	this.animate = options.animate;
	this.animationDuration = options.animationDuration || 500;
	this.selectCluster_ = (options.selectCluster !== false);

	this.callback = options.callback
	// Create a new overlay layer for 
	var overlay = this.overlayLayer_ = new ol.layer.Vector({
		source: new ol.source.Vector({
			features: new ol.Collection(),
			useSpatialIndex: true
		}),
		name: 'Cluster overlay',
		updateWhileAnimating: true,
		updateWhileInteracting: true,
		displayInLayerSwitcher: false,
		style: options.featureStyle
	});
	// Add the overlay to selection
	if (options.layers) {
		if (typeof (options.layers) == "function") {
			var fn = options.layers;
			options.layers = function (layer) {
				return (layer === overlay || fn(layer));
			};
		}
		else if (options.layers.push) {
			options.layers.push(this.overlayLayer_);
		}
	}
	// Don't select links
	if (options.filter) {
		var fn = options.filter;
		options.filter = function (f, l) {
			//if (l===overlay && f.get("selectclusterlink")) return false;
			if (!l && f.get("selectclusterlink")) return false;
			else return fn(f, l);
		};
	}
	else options.filter = function (f, l) {
		//if (l===overlay && f.get("selectclusterlink")) return false; 
		if (!l && f.get("selectclusterlink")) return false;
		else return true;
	};
	this.filter_ = options.filter;
	ol.interaction.Select.call(this, options);
	this.on("select", this.selectCluster.bind(this));
};
ol.inherits(ol.interaction.SelectCluster, ol.interaction.Select);
/**
* Remove the interaction from its current map, if any,  and attach it to a new
* map, if any. Pass `null` to just remove the interaction from the current map.
* @param {ol.Map} map Map.
* @api stable
*/
ol.interaction.SelectCluster.prototype.setMap = function (map) {
	if (this.getMap()) {
		this.getMap().removeLayer(this.overlayLayer_);
	}
	if (this._listener) ol.Observable.unByKey(this._listener);
	this._listener = null;
	ol.interaction.Select.prototype.setMap.call(this, map);
	this.overlayLayer_.setMap(map);
	// map.addLayer(this.overlayLayer_);
	if (map && map.getView()) {
		this._listener = map.getView().on('change:resolution', this.clear.bind(this));
	}
};
/**
* Clear the selection, close the cluster and remove revealed features
* @api stable
*/
ol.interaction.SelectCluster.prototype.clear = function () {
	this.getFeatures().clear();
	this.overlayLayer_.getSource().clear();
};
/**
* Get the layer for the revealed features
* @api stable
*/
ol.interaction.SelectCluster.prototype.getLayer = function () {
	return this.overlayLayer_;
};
/**
* Select a cluster 
* @param {ol.Feature} a cluster feature ie. a feature with a 'features' attribute.
* @api stable
*/
ol.interaction.SelectCluster.prototype.selectCluster = function (e) {
	// Nothing selected
	if (!e.selected.length) {
		this.clear();
		return;
	}
	// Get selection
	var feature = e.selected[0];
	// It's one of ours
	if (feature.get('selectclusterfeature')) return;
	// Clic out of the cluster => close it
	var source = this.overlayLayer_.getSource();
	source.clear();
	var cluster = feature.get('features');
	// Not a cluster (or just one feature)
	if (!cluster || cluster.length == 1) return;
	// Remove cluster from selection
	if (!this.selectCluster_) this.getFeatures().clear();
	var center = feature.getGeometry().getCoordinates();
	// Pixel size in map unit
	var pix = this.getMap().getView().getResolution();
	var r = pix * this.pointRadius * (0.5 + cluster.length / 4);
	// Draw on a circle
	if (!this.spiral || cluster.length <= this.circleMaxObjects) {
		var max = Math.min(cluster.length, this.circleMaxObjects);
		for (var i = 0; i < max; i++) {
			var a = 2 * Math.PI * i / max;
			if (max == 2 || max == 4) a += Math.PI / 4;
			var p = [center[0] + r * Math.sin(a), center[1] + r * Math.cos(a)];
			var cf = new ol.Feature({
				selectclusterfeature: true,
				features: [cluster[i]],
				geometry: new ol.geom.Point(p),
				type: cluster[i].get('type')
			});
			//console.log('设置样式')
			//cf.setStyle(cluster[i].getStyle());
			source.addFeature(cf);
			var lk = new ol.Feature({ selectclusterlink: true, geometry: new ol.geom.LineString([center, p]) });
			source.addFeature(lk);
		};
	}
	// Draw on a spiral
	else {
		// Start angle
		var a = 0;
		var r;
		var d = 2 * this.pointRadius;
		var features = new Array();
		var links = new Array();
		var max = Math.min(this.maxObjects, cluster.length);
		// Feature on a spiral
		for (var i = 0; i < max; i++) {
			// New radius => increase d in one turn
			r = d / 2 + d * a / (2 * Math.PI);
			// Angle
			a = a + (d + 0.1) / r;
			var dx = pix * r * Math.sin(a)
			var dy = pix * r * Math.cos(a)
			var p = [center[0] + dx, center[1] + dy];
			var cf = new ol.Feature({
				selectclusterfeature: true,
				features: [cluster[i]],
				geometry: new ol.geom.Point(p),
				type: cluster[i].get('type')
			});
			//cf.setStyle(cluster[i].getStyle()); 
			source.addFeature(cf);
			var lk = new ol.Feature({ selectclusterlink: true, geometry: new ol.geom.LineString([center, p]) });
			source.addFeature(lk);
		}
	}
	if (this.animate) this.animateCluster_(center)
	else {
		this.callback && this.callback(source.getFeatures())
	}
};
/**
* Animate the cluster and spread out the features
* @param {ol.Coordinates} the center of the cluster
*/
ol.interaction.SelectCluster.prototype.animateCluster_ = function (center) {
	// Stop animation (if one is running)
	if (this.listenerKey_) {
		this.overlayLayer_.setVisible(true);
		ol.Observable.unByKey(this.listenerKey_);
	}
	// Features to animate
	var features = this.overlayLayer_.getSource().getFeatures();
	if (!features.length) return;
	this.overlayLayer_.setVisible(false);
	var style = this.overlayLayer_.getStyle();
	var stylefn = (typeof (style) == 'function') ? style : style.length ? function () { return style; } : function () { return [style]; };
	var duration = this.animationDuration || 500;
	var start = new Date().getTime();
	// Animate function
	function animate(event) {
		var vectorContext = event.vectorContext;
		// Retina device
		var ratio = event.frameState.pixelRatio;
		//console.log(ratio)
		var res = event.target.getView().getResolution();
		var e = ol.easing.easeOut((event.frameState.time - start) / duration);
		for (var i = 0, feature; feature = features[i]; i++) if (feature.get('features')) {
			var pt = feature.getGeometry().getCoordinates();
			pt[0] = center[0] + e * (pt[0] - center[0]);
			pt[1] = center[1] + e * (pt[1] - center[1]);
			var geo = new ol.geom.Point(pt);
			// Image style
			var st = stylefn(feature, res);
			for (var s = 0; s < st.length; s++) {
				var sc;
				// OL < v4.3 : setImageStyle doesn't check retina
				var imgs = ol.Map.prototype.getFeaturesAtPixel ? false : st[s].getImage();
				if (imgs) {
					sc = imgs.getScale();
					imgs.setScale(ratio);
				}
				// OL3 > v3.14
				if (vectorContext.setStyle) {
					vectorContext.setStyle(st[s]);
					vectorContext.drawGeometry(geo);
				}
				// older version
				else {
					vectorContext.setImageStyle(imgs);
					vectorContext.drawPointGeometry(geo);
				}
				if (imgs) imgs.setScale(sc);
			}
		}
		// Stop animation and restore cluster visibility

		if (e > 1.0) {
			ol.Observable.unByKey(this.listenerKey_);
			this.overlayLayer_.setVisible(true);
			this.callback && this.callback(features)
			this.overlayLayer_.changed();
			return;
		}
		// tell OL3 to continue postcompose animation
		event.frameState.animate = true;
	}
	// Start a new postcompose animation
	this.listenerKey_ = this.getMap().on('postcompose', animate.bind(this));
	//select.getMap().renderSync();
};
