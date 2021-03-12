'use strict';

//地图事件通道
export default class Eventbus {
  constructor(){
    this.pointermove = []
    this.click = []
    this.singleclick = []
    this.dblclick = []
  }
}