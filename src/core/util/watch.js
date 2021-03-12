'use strict';

const watch = Object.create(null)

watch.def = (target ,key, opt) => {
    typeof opt === 'function' && (opt = {set:opt})
    let value = opt.value
    
    Object.defineProperty(target,  key,{
        get: function(){
            opt.beforeGet && opt.beforeGet(value);
            return opt.get ? opt.get(value) : value
        },
        set: function(newVal){
            if(value !== newVal){
                opt.beforeSet && opt.beforeSet(value)
                value = newVal
                opt.set && opt.set(value)
                target['__'+key] && target['__'+key].forEach(item => {
                    item && item(value)
                });
            }
            return newVal
        }
    })
}

//增加/删除get、set回调,事件bus
watch.addSub = (target ,key, sub) => {
    if( !target['__'+key] ){
        target['__'+key] = []
    }
    target['__'+key].push( sub )
}
watch.removeSub = (target ,key, sub) => {
    remove(target['__'+key], sub)
}
function remove(arr, item) {
    if(arr.length) {
        var index = arr.indexOf(item);
        if(index > -1) {
            return arr.splice(index, 1)
        }
    }
}

export default watch