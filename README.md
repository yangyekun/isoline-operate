### isoline-operate介绍

这是一个操作等值线的工具包。

### 安装

在浏览器中，仅需要添加一个script标签：
```
<script lang="javascript" src="dist/isoline-operate.min.js"></script>
```

使用 [npm](https://www.npmjs.com/package/isoline-operate)：
```
$ npm install isoline-operate --registry http://192.168.11.171:9000
```

使用 [bower](https://bower.io/search/?q=isoline-operate)：
```
//暂未开启
```

### 项目依赖

项目依赖 [openlayer](https://openlayers.org/)、JQuery、[layer](https://layer.layui.com/)。请在使用前，确保系统中已引入这些依赖。

### 用法

isoline-operate用法简单，采用面向对象的方式，对外导出了一个类，只需要在项目中对该类进行实例化即可。
```
import IsolineOperate from 'isoline-operate'

let isolineOperate = new IsolineOperate({
	//地图实例，必须项
	map: olMap
})
```

对该类的实例化需要传递一些参数，所有参数及参数数值如下所示，如果你的配置和下面给出的数值一样，则可以忽略该参数(map除外，这是必须要传递进来的)
```
import IsolineOperate from 'isoline-operate'

let isolineOperate = new IsolineOperate({
	//地图实例，必须项
	map: olMap,
	projection: "EPSG:3857", //地图所用坐标系，涉及到坐标转换，默认"EPSG:3857"
	//存放工具来的元素，可以是html元素或选择器
	//未选择，则创建一个添加到body下
	el: '#tools', 

	//等值线数据，格式参照 lng,lat:lng,lat:lng,lat:a,10|lng,lat:lng,lat:lng,lat:a,25
	//如果传入的是抽稀后的控制点数据，则格式一样，只需要选择不抽稀即可
	line: '',

	//等值线级别
	lineLevel: ['0','10','25','50','100','250','400'],

	//等值线平滑抽稀相关配置
	lineOption: {
		//等值线平滑设置
		cspline: 3, //平滑所用方法(0, 1, 2, 3, 4, 6, 7, 10)，0表示不平滑 3 效果最好
		tension: 0.5, //平滑阈值
		pointsPerSeg: 33, //平滑后两点之间差值点数，非确定值，只是一种趋势
		dpt: false, //是否显示分割点

		//线数据抽稀使用方法
		sparse: 1, // 0 - 3 0表示不抽稀
		//抽稀的基础参数配置
		defaultSparseOpt: {
			max: 40, //抽稀后剩余的最多控制点数
			min: 4, //抽稀后剩余的最少控制点数
			tolerance: 0.35, //抽稀阈值
		},
		//分别设置每条线抽稀条件
		//line 代表线的长度(km) 这是给的是全国下比较合适的抽稀比例，省级及以下可按情况减小
		otherSparseOpt: [
			{line: '0-500', min: 4, max: 6, tolerance: ''},
			{line: "500-1000", min: 5, max: 8, tolerance: ''},
			{line: "1000-5000", min: 10, max: 25, tolerance: ''},
			{line: "5000-", min: 20, max: 50, tolerance: '0.4'}
		]
	},

	showLineValue: true, //是否显示等值线值

	layerIndex: 6, //等值线、控制点的图层层级
	showMake: true, //是否开启添加标记功能 -- 之前的添加标记改编而来
	//标记分为标记和标记点，是否显示标记点
	showMakePoint: true,
	//初始的标记数据，格式 lng,lat:a,+|lng,lat:a,4|lng,lat:a,-|lng,lat:a,+
	makeData: "",

	//样式
	styles: {
		//标记点样式
		makePoint: new ol.style.Circle({
			radius: 4,
			fill: redFill,
			stroke: whiteStroke2
		}),
		makeValue: { //ol.style.Text的配置项
			font: 'bold 20px sans-serif',
			offsetY: -10,
			fill: redFill
		},
		//激活后的标记点样式
		makePointActive: new ol.style.Circle({
			fill: activeFill,
			stroke: blackStroke, //whiteStroke2,
			radius: 4
		}),
		makeValueActive: { //ol.style.Text的配置项
			font: 'bold 20px sans-serif',
			offsetY: -10,
			fill: redFill
		},

		//控制点样式
		linePoint: new ol.style.Style({
			image: new ol.style.Circle({
				fill: blackFill, //blueFill2,
				stroke: whiteStroke,
				radius: 4
			})
		}),
		//激活后的控制点样式
		linePointActive: new ol.style.Style({
			image: new ol.style.Circle({
				fill: activeFill,
				stroke: blackStroke, //whiteStroke,
				radius: 4
			})
		}),

		//等值线样式
		lineStyle: new ol.style.Stroke({ 
			color: "red", 
			width: 2 
		}),
		//激活后的等值线样式
		activeLineStyle: new ol.style.Stroke({ 
			color: "#00FEFC",  //"#FFCC33"  71C6FF 1954ee 00f
			width: 3 
		}),
		//等值线分割点
		splitLinePoint: new ol.style.Stroke({color: "blue", width: 1}),

		//等值线值的样式
		lineValue: {
			font: 'bold 13px sans-serif',
			offsetY: 10,
			fill: blueFill,
		}
	}
})
```

上面配置项中用到了一些样式，如redFill、blackFill等，这些是默认的样式，具体样式如下：
```
//红色
const redFill = new ol.style.Fill({ color: '#f00' })
//黑色
const blackFill = new ol.style.Fill({ color: '#000' })
//蓝色
const blueFill = new ol.style.Fill({ color: '#00f' })

//黄色
const activeFill = new ol.style.Fill({ color: 'rgba(255, 204, 51, 1)' })

//白色
const whiteStroke = new ol.style.Stroke({
  color: 'rgba(255, 255, 255, 1)',
  width: 1
})
const whiteStroke2 = new ol.style.Stroke({
  color: 'rgba(255, 255, 255, .5)',
  width: 1
})
//黑色
const blackStroke = new ol.style.Stroke({
  color: 'rgba(0, 0, 0, 1)',
  width: 1
})
```

对于实例化的IsolineOperate类，提供了三个API供使用：
```
1、isolineOperate.getData(): 获取操作后的等值线及标记数据。
2、isolineOperate.getFormatData(): 获取操作后的等值线及标记数据，与上面不同，这个api返回的数据是处理后的，拼接成字符串的数据。
3、isolineOperate.setIsolineData(line, make): 根据传入的线数据、标记数据渲染图层。数据格式参见配置项说明。
```

### 等值线操作
##### 1、添加等值线
在工具栏中选择等值线值，点击添加等值线按钮，通过鼠标左键增加控制点来生成等值线，点击鼠标左键可结束绘制。结束时的结束点与起始点距离在一定范围内时，会自动吸附在一起，形成闭合圈。

##### 2、选择等值线
点击绘制完的等值线，等值线处于高亮状态，这时候代表等值线已选中，对于选中的等值线可以进行删除，移动等操作。再次点击选中的等值线，会出现控制线，此时可以右键添加控制点，或拖拽控制点进行等值线修改。
注意：双击不会出现控制点，需要的是两次'单击'

##### 3、删除等值线
1、鼠标右键点击等值线，在右键菜单中点击删除等值线，可删除等值线。
2、当等值线处于选中状态时，按下键盘BackSpace键(退格键)或Delete键(删除键)也可以进行等值线删除。

##### 4、修改等值线值
鼠标右键点击等值线，在右键菜单中点击修改等值线值，在弹出框中选择新的等值线值并确定，即可修改等值线值。

##### 5、移动等值线
1、两次'单击'等值线，出现控制点后，鼠标拖拽移动控制点，即可进行等值线的修改。
2、当等值线处于选择状态下，通过鼠标拖拽，可移动等值线。
3、当等值线处于选择状态下，通过键盘上下左右键，可微调移动等值线。

##### 6、添加控制点
两次'单击'等值线，出现控制点后，鼠标右键点击等值线，在右键菜单中点击添加控制点，可在该位置处添加一个控制点，并重新平滑等值线。

##### 7、删除控制点
1、两次'单击'等值线，出现控制点后，鼠标右键点击控制点，在右键菜单中点击删除控制点，可删除该控制点。
2、鼠标左键点击控制点，此时控制点处于选中状态，按下键盘BackSpace键(退格键)可按顺时针逐个删除控制点，按下键盘Delete键(删除键)可按逆时针逐个删除控制点。

##### 8、添加标记
点击添加标记按钮，通过鼠标左键或右键点击地图某处来生成标记，在弹出框中填入标记的值并确定，就会在点击处生成一个标记。

##### 9、移动标记
点击标记，此时标记处于选中状态，通过鼠标拖拽标记来进行移动。

##### 10、修改标记值
鼠标右键点击标记，在右键菜单中点击修改标记值，在弹出框中填入新的标记值并确定，即可修改标记值。

##### 11、删除标记
1、鼠标右键点击标记，在右键菜单中点击删除标记，可删除标记。
2、当标记处于选中状态时，按下键盘BackSpace键(退格键)或Delete键(删除键)也可以进行标记删除。

##### 12、裁剪
裁剪功能是针对等值线的，在工具栏中点击裁剪按钮，此时裁剪处于激活状态，鼠标放到等值线上会出现剪刀标志，按下左键即可对等值线进行裁剪。
对于非闭合的等值线，点击一下等值线即可把等值线裁剪为两份。对于闭合线，需要裁剪出一条路径出来，第一次点击等值线的位置是起始路径，中间点击地图会不断添加路径，最后再点击一下等值线为结束路径。

##### 12、变形
变形也能对标记使用，但基本没啥用，所以更多还是对等值线使用。在工具栏中点击变形按钮，此时变形处于激活状态，鼠标点击等值线，选中等值线，出现变形框，通过拉伸旋转等操作，进行等值线变形操作。

##### 12、偏移
偏移主要分三个功能：1、偏移一个要素；2、复制并偏移一个要素；3、复制一个要素
1、偏移一个要素
该功能也能对标记使用，但基本就是移动标记，所以更多还是对等值线使用。在工具栏中点击偏移按钮，此时偏移处于激活状态，鼠标拖拽等值线就可以对等值线进行偏移。不了解的会以为偏移就是变形(放大、缩小)，但我想告诉你，他并不是变形，他很神奇(虽然他基本没有被使用过)，这需要你自己去尝试。

2、复制并偏移一个要素
和第一个功能类似，只是在元要素的基础上复制了一个要素，并对复制出来的要素进行偏移。使用方法是按住ctrl键进行鼠标拖拽。

3、复制并移动一个要素
这是三个功能中使用最多的，同时按住ctrl + alt键进行鼠标拖拽要素，可以复制一个要素，并移动其位置。

##### 13、复制粘贴
没错，就是你以为的那个ctrl + c、ctrl + v。选中等值线或标记，按下ctrl + c进行复制，在按下ctrl + v进行粘贴。

##### 14、撤销与恢复
对于等值线和标记的每一步操作(其实只有15步)，都有记录，通过工具栏中的撤销按钮可将数据退回到上一步，同样的通过恢复按钮可以恢复撤销的数据，将数据恢复到下一步。没错，他们的快捷键是ctrl + z和ctrl + y。