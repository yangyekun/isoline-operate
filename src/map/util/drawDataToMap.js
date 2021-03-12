'use strict';

//判断两个点集是否相等
export function equals(coord1, coord2) {
  let equals = true;
  for (let i = coord1.length - 1; i >= 0; --i){
    if (coord1[i] != coord2[i]) {
      equals = false;
      break
    }
  }
  return equals
}


//绘制等值面
export function createMultiPolygon(data, option){
  let yljbArr = option.yljbArr
  let colors = option.colors
  let fs = getPolygonData(data, function(index, coords, value, weight){
    let level = yljbArr.indexOf(value)
		let dzmColor = 'rgba(0,0,0,0)'
		if(level >= 0){
			level += weight == -1 ? 0 : 1
			dzmColor = colors[level].trim()
			dzmColor = 'rgba(' + dzmColor + ',1)'
		}
		return {
      value: value + ',' + weight,
      level: level,
      color: dzmColor,
      coors: [coords]
    }
	})
	let fo = []
	fs.forEach(item => {
		if(item.coors && item.coors[0] && item.coors[0].length > 3){
			if(!fo[item.level]){
				fo[item.level] = []
			}
			fo[item.level].push(item);
		}
	})

	let geofs = []
  //console.time('test')
  fo.forEach((item, index)=>{
    if(/^rgba?\(255,\s*255,\s*255/.test(item.color))return;
    item.forEach(pitem => {
      let flag = true
      if(fo[index - 1]){
        testC(pitem, fo[index - 1])
      }
      if(fo[index + 1]){
        flag = testC(pitem, fo[index + 1])
			}
			
			if(!flag)return;

			geofs.push(option.format ? option.format(pitem) : pitem)
    })
  })

  return geofs
}

export function getPolygonData(data, fn){
	if(!data)return [];
	data = data.trim().split("|");
	
  let featureArray = [];
  let pointArray = [];
	
	let prevPoint = ''//, count = 0
	
  for (let i = 0; i < data.length; i++) {
    if (data[i] == "")continue;
    let conArr;
    try {
      conArr = data[i].split(":");
    } catch (e) {
      console.error(e.stack);
      continue;
    }
      
    //把最后一位的a,10,1提取出来
    let info = conArr.pop().split(',')
    
    let val = info[1]
		val = val < 10 && val >= 0 ? '0' : val;
		//console.log(val)
    
		if(isNaN(val)/*  || val == 0 */)continue;
		
    prevPoint = ''
    
    for(let j=0;j<conArr.length;j++){
      let LonLatArr = conArr[j].split(",");
      if (-180>LonLatArr[0] || LonLatArr[0]>180 || -90>LonLatArr[1] || LonLatArr[1]>90){
        console.log('错误数据::' + conArr[j])
        continue
      }

      //去除重复点
      if(prevPoint == conArr[j]){
        //count++
        //console.log('重复点：' + prevPoint)
        continue
      }else{
        prevPoint= conArr[j]
      }

			pointArray.push(LonLatArr.map(Number))
		}
		
		if(!equals(pointArray[0], pointArray[pointArray.length - 1])){
      pointArray.push(pointArray[0])
		}
		
    pointArray.length > 3 && featureArray.push(fn(i, pointArray, val, info[2]));
		
		pointArray = [];
  }
	//console.log('重复点个数：' + count)
  return featureArray
}

function testC(pitem, childs){
  let p = new ol.geom.Polygon([pitem.coors[0]])
  let areaP = p.getArea()
  for(let i = 0; i < childs.length; i++){
    let citem = childs[i]
    let c = new ol.geom.Polygon([citem.coors[0]])
    let areaC = c.getArea()
    let contains = containsP( p, citem.coors[0] )
    if(areaP == areaC && contains){
      return false
    }
    if(areaP > areaC && contains){
      //pitem.coors = pitem.coors.concat(citem.coors)
      //pitem.coors.push( citem.coors[0] )
      testP(pitem.coors, citem.coors[0], c, areaC)
    }
  }
  return true
}

function testP(pcs, cs, c, areaC){
  for(let i = 1; i < pcs.length; i++){
    let p = new ol.geom.Polygon([pcs[i]])
    let areaP = p.getArea()
    let contains1 = containsP( p, cs )
    let contains2 = containsP( c, pcs[i] )
    if(areaP > areaC && contains1){
      //已经存在面包含这个面
      return;
    }
    if(areaC > areaP && contains2){
      //这个面包含已存在的面
      //删除已存在的面
      pcs.splice(i, 1)
      i--
    }
  }
  pcs.push(cs)
}

//如果coors全在polygon内，则polygon包含coors
//如果coors有一个在polygon内，则定为polygon包含coors
//如果coors有一个不在polygon内，则定为polygon不包含coors
function containsP(polygon, coors){
  //console.log(polygon)
  //return coors.every(item => {
  return coors.some(item => {
    return polygon.containsXY(item[0], item[1])
  })
}


/// -------------------------------------
let errorObj;
//根据面的包含关系生成树，顺便检验交叉线
function geoTree(fs, testCross){
  let tree = {
		node: null,
		parent: null,
		children: []
  }
  fs.forEach(item => {
    geoTreeNode(item, tree, testCross)
  })

  return tree
}
function geoTreeNode(polygon, tree, testCross){
	let node = {
		node: polygon,
		parent: tree,
		children: []
	}

	let Cflag = 0
	for(let i = 0; i < tree.children.length; i++){
		let cpolygon = tree.children[i]
		let flag = judge(polygon.coors, cpolygon.node.coors)
		if(!testCross && flag == 3){
      //相交的面，边界位置重叠数据的锅
      let areaa = getArea(polygon.coors)
      let areab = getArea(cpolygon.node.coors)
      if(areaa == areab){
        //面积相等，基本是台湾海南部分，返回的多重面，这时，大致的用数值判断下，数值大的在上面
        flag = polygon.value > cpolygon.node.value ? 2 : 1
      }else{
        flag = areaa > areab ? 1 : 2
      }
		}
		Cflag += flag
		switch(flag){
			case 0: 
				//'相离';
				break;
				//return false
			case 1: 
				//'A包含B';
				if(tree.children.indexOf(node) == -1){
					tree.children.push(node)
				}
				cpolygon.parent = node
				node.children.push(cpolygon)
				tree.children.splice(i--, 1)
				break;
			case 2: 
				//'B包含A';
				return geoTreeNode(polygon, cpolygon)
			case 3: 
        //'相交'; 
        errorObj = {
					msg: '错误：等值线出现交叉!',
					code: 3,
					data: [polygon, cpolygon.node]
				}
				throw new Error('testlineErr: 3');
		}
	}

	Cflag == 0 &&	tree.children.push(node)
}
function getArea(polygon){
  let area = 0;
  let len = polygon.length
  let x1 = polygon[len - 1][0]
  let y1 = polygon[len - 1][1]
  for(let i = 0; i < len; i++){
    let x2 = polygon[i][0];
    let y2 = polygon[i][1];
    area += y1 * x2 - x1 * y2;
    x1 = x2;
    y1 = y2
	}
  return Math.abs(area / 2)
}
//等值线规则检验
function testDzxTreeChildren(tree, yljbArr, option){
	if(tree.children && tree.children.length){
		tree.children.forEach(item => {
			let node = item.node
			let pnode = item.parent.node
			let children = item.children || []

			if(!pnode){
        if(option.testTop && node.value != Number(yljbArr[0])){
          errorObj = {
            msg: `错误：等值线数值应从${yljbArr[0]}开始!`,
            code: 1,
            data: [node]
          }
          throw new Error('testlineErr: 1');
        }

				node.weight = 1
				return testDzxTreeChildren(item, yljbArr)
      }
      
			let index = yljbArr.indexOf(node.value)
      let pindex = yljbArr.indexOf(pnode.value)
      
      if(option.testJump && Math.abs(index - pindex) > 1){
        errorObj = {
					msg: '错误：等值线存在跳变!',
					code: 2,
					data: [pnode, node]
				}
				throw new Error('testlineErr: 2');
			}

			//正确的等值线 相邻等值线不可能相等，但我们的系统中允许相等，比如 0-0，10-10，25-25
			//这是因为省略了中间等值线：0-10-0，10-25-10，10-0-10等
			//所以相邻等值线的权重是相反的
			if(pindex == index){
				node.weight = -1 * pnode.weight
				return testDzxTreeChildren(item, yljbArr, option)
			}

      if(!children.length){ //没有子元素
				return node.weight = pnode.weight
			}

			let cnode = children.find(citem => citem.node.value != node.value)
			if(!cnode){
				//有子元素，但是子元素的数值和父元素一致
				node.weight = pnode.weight
				return testDzxTreeChildren(item, yljbArr)
			}

			let cindex = yljbArr.indexOf(cnode.node.value)
			let cflag = index < cindex
			if(option.testJump && children.some(citem => {
        let ccindex = yljbArr.indexOf(citem.node.value)
        return (index <= ccindex) != cflag
			})){
        errorObj = {
					msg: '错误：等值线数值存在跳变!',
					code: 2,
					data: children
        }
				throw new Error('testlineErr: 2');
			}
			
			if(index < cindex){
				node.weight = 1
			}else if(index > cindex){
				node.weight = -1
			}
			return testDzxTreeChildren(item, yljbArr)
		})
	}
}
//获取树叶子节点
function flatTreeNode(list){
	let result = [], children = []
	list.forEach(item => {
		let node = item.node

    node.coors = (item.children || []).reduce((cs, citem) => {
      children.push(citem)
      let cnode = citem.node
      cs.push(cnode.coors)
      return cs
    }, [node.coors])

    result.push(node)
  })
  
  return children.length ? result.concat(flatTreeNode(children)) : result
}
export function createMultiPolygon2(data, option){
  //console.time('geoTreeNode')
  let yljbArr = option.yljbArr
  let colors = option.colors
	let fo = [], fs = getPolygonData(data, function(index, coords, value, weight){
		return {
      value: value,
      //index: index,
      coors: coords
    }
  })
  errorObj = null;
	try {
		let tree = geoTree(fs, option.testCross)
    testDzxTreeChildren(tree, yljbArr, option)
    console.log(tree)
		fo = flatTreeNode(tree.children)
	} catch (error) {
    console.log(error)
    if(errorObj){
      console.log(errorObj)
    }
  }
  console.log(fo)
  errorObj = null
	//console.timeEnd('geoTreeNode')
  
  let geofs = []
  fo.forEach(item => {
    let level = yljbArr.indexOf(item.value), color = 'rgba(0,0,0,0)'
    if(level >= 0){
			level += item.weight > 0 ? 1 : 0
			color = colors[level].trim()
			color = 'rgba(' + color + ',1)'
		}
		item.color = color
    item.level = level

    //白色不渲染
    if(!/^rgba?\(255,\s*255,\s*255/.test(color)){
      geofs.push(option.format ? option.format(item) : item)
    }
  })

  return geofs
}

export function pointInPolygon3(point, polygon) {
  let x = point[0], y = point[1]
  let wn = 0;
  let x1 = polygon[0][0];
  let y1 = polygon[0][1];
  for (let i = 0; i < polygon.length; i++) {
    let x2 = polygon[i][0];
    let y2 = polygon[i][1];
    if (y1 <= y) {
      if (y2 > y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) > 0){
        wn++;
      }
    } else if (y2 <= y && (x2 - x1) * (y - y1) - (x - x1) * (y2 - y1) < 0){
      wn--;
    }
    x1 = x2;
    y1 = y2
  }
  return wn !== 0
}
export function judge(coordsA, coordsB){
	//every   some: 可能对于重合的，也归为了包含
  let boola = coordsA.some(item => {
    return pointInPolygon3(item, coordsB)
  }) ? 1 : 0;
  let boolb = coordsB.some(item => {
    return pointInPolygon3(item, coordsA)
  }) ? 1 : 0;

  //return ['相离', 'A包含B', 'B包含A', '相交'][boola * 2 + boolb]
  return boola * 2 + boolb
}

//等值线转等值面
export function dzxTodzm(features, option){
  //console.time('geoTreeNode')
  //opt: 级别数组 颜色数组 边界集合1 边界集合2(非闭合线) 三种检测方法的开启 fn结构数据的格式化
  let yljbArr = option.yljbArr
  let colors = option.colors
  let fo = [];
  errorObj = null;
	try {
		let tree = geoTree(features, option.testCross)
    testDzxTreeChildren(tree, yljbArr, option)
    console.log(tree)
		fo = flatTreeNode(tree.children)
	} catch (error) {
    console.log(error)
    if(errorObj){
      console.log(errorObj)
    }
  }
  console.log(fo)
  errorObj = null
	//console.timeEnd('geoTreeNode')
  
  let geofs = []
  fo.forEach(item => {
    let level = yljbArr.indexOf(item.value), color = 'rgba(0,0,0,0)'
    if(level >= 0){
			level += item.weight > 0 ? 1 : 0
			color = colors[level].trim()
			color = 'rgba(' + color + ',1)'
		}
		item.color = color
    item.level = level

    //白色不渲染
    if(color !== 'rgba(255,255,255,1)'){
      geofs.push(option.format ? option.format(item) : item)
    }
  })

  return geofs
}