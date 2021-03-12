'use strict';

//历史记录
export default class MyHistory {
  constructor(){
    this.index = -1; //撤销恢复的指针
    this.data = [];
    this.callback = null;
    this.pushed = null;
  }

  push(data){
    if(this.index < this.data.length - 1){
      this.data = this.data.slice(0, this.index + 1)
    }
    this.data.push(data)
    this.index++
    if(this.data.length === 15){
      this.data = this.data.slice(5, 15)
      this.index = 10
    }

    this.pushed && this.pushed(this.index, this.data[this.index], this.data)
  }

  forward(){//可加载历史列表中的下一个 URL
    if(this.index >= this.data.length - 1){
      return false
    }
    this.index++
    this.callback && this.callback(this.index, this.data[this.index], this.data)
  }

  back(){//加载 history 列表中的前一个 URL
    if(this.index <= 0){
      return false
    }
    this.index--
    this.callback && this.callback(this.index, this.data[this.index], this.data)
  }

  go(index){//加载 history 列表中的某个具体页面
    this.index += index
    this.index = this.index < 0 ? 0 : this.index > this.data.length - 1 ? this.data.length - 1 : this.index
    this.callback && this.callback(this.index, this.data[this.index], this.data)
  }

  clear(data){//清空历史记录
    //console.log('clear')
    //data: undefined data
    this.data = data ? [data] : [];
    this.index = this.data.length - 1;
    this.pushed && this.pushed(this.index, this.data[this.index], this.data)
  }
}