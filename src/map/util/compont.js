'use strict';
//消息提示

let msgdata = Object.create(null)

let opt = {
	$parent: null
}

let count = 0;

function checkDate(date, $a, key){
	let t = new Date() - date,
		ms = t % 1000,
		s = t - ms > 0 ? (( t - ms ) / 1000 ) % 60 : 0 ,
		m = t - s*1000 - ms > 0 ? (t - s*1000 - ms)/(1000 * 60) % 60 : 0 ,
		tt = (m<10?'0':'') + m + ":" + (s<10?'0':'') + s + "." + (ms<10?'00':ms<100?'0':'') + ms
	$a.html(tt)
	msgdata[key] = setTimeout(checkDate, 100, date, $a, key)
}

function creatTipDom(msg, key, type){
	let $dom = msgdata[key + '_dom'] = $(`
		<div class="toolTips ${type || ''}" data-key="${key}">
			<span class="content">${msg || '正在进行数据查询 请稍候'}</span>
			<a class="time"></a>
			<i class="tip-close wm-icon icon-guanbi"></i>
		</div>
	`);

	let $parent = opt.$parent || $('#map')
	let $tipBox = $parent.find('.tipBox')
	if(!$tipBox.length){
		$tipBox = $('<div class="tipBox"></div>');
		$tipBox.on('click', '.tip-close', function(){
			let key = $(this).closest('.toolTips').data('key')
			closeMsg(key)
		});
		$parent.append($tipBox)
	}

	$tipBox.append($dom.fadeIn())
	return $dom
}

function alertMsg(msg, key){
	let $dom, time;
	if(typeof key !== 'string'){
		time = key || 3000
		key = undefined
	}

	if(key && msgdata[key]){
		clearTimeout( msgdata[key] )
		$dom = msgdata[key + '_dom']
	}else{
		count++;
		key = key || ('default_' + count)
		$dom = creatTipDom(msg, key)
	}

	if(key == ('default_' + count)){
		msgdata[key] = setTimeout(function(){ $dom.remove() }, time)
	}else{
		var date = new Date(), $a = $dom.children('a').html('')
		msgdata[key] = setTimeout(checkDate, 100, date, $a, key)
	}
}

function closeMsg(key){
	if(key && msgdata[key]){
		clearTimeout(msgdata[key])
		let $dom = msgdata[key + '_dom']

		delete msgdata[key]
		delete msgdata[key + '_dom']

		$dom && $dom.fadeOut(800, function(){ $dom.remove() });
	}
}

function creatMsgFn(type){
	return function(msg, time){
		count++;
		time = time === undefined ? 10 * 60 * 1000 : time
		let key = type + '_' + count
		let $dom = creatTipDom(msg, key, type)

		msgdata[key] = setTimeout(function(){ $dom.remove() }, time)
	}
}

function existKey(key){
	return !!msgdata[key]
}

const compont = {
	opt: opt,
	alertMsg: alertMsg,
	closeMsg: closeMsg,
	errorMsg: creatMsgFn('error'),
	warningMsg: creatMsgFn('warning'),
	successMsg: creatMsgFn('success'),
	existKey: existKey
}

export default compont