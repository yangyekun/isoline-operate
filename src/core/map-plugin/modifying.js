'use strict';

 /* modifying */
 ol.interaction.Modify.prototype.willModifyFeatures_ = function(evt) {
    if (!this.modified_) {
        this.modified_ = true;
        this.dispatchEvent(new ol.interaction.Modify.Event(ol.interaction.Modify.EventType.MODIFYSTART,this.features_,evt))
    }else{
        this.dispatchEvent(new ol.interaction.Modify.Event('modifying',this.features_,evt))
    }
}