import DouglasPeucker from '../map-plugin/douglas_peucker'
import DouglasPeucker1 from '../map-plugin/douglas_peucker.1'
import DouglasPeucker2 from '../map-plugin/douglas_peucker.2'

export function getIsoline(data, option, formatter){
  if(!data)return [];
  data = data.trim().split("|");

  let prevPoint;
  let dzxArray = data.map(item => {
    if(!item)return '';

    let coors = item.split(':')
    //把最后一位的a,10,1提取出来
    let value = coors.pop()
    value = value.split(',')
    value = value[1] + ',' + value[2]

    prevPoint = '';
    coors = coors.map(citem => {
      let LonLatArr = citem.split(',').map(Number)
      if (-180 > LonLatArr[0] || LonLatArr[0] > 180 || -90 > LonLatArr[1] || LonLatArr[1] > 90){
        console.log('错误数据::' + LonLatArr)
        console.log(item)
        return ''
      }

      //去除重复点
      if(prevPoint == LonLatArr){
        return ''
      }else{
        prevPoint = LonLatArr
      }
      return LonLatArr
    }).filter(i => !!i);

    if(option.sparse){//是否抽稀
      let linelength = getLength(coors)

      let fn = option.sparse == 1 ? DouglasPeucker : option.sparse == 2 ? DouglasPeucker1 : DouglasPeucker2;

      let tolerance, min, max
      option.otherSparseOpt.some(item => {
        var ls = item.line.split('-')
        if((ls[0] ? (ls[0] < linelength) : true) && (ls[1] ? (linelength <= ls[1]) : true)){
          tolerance = item.tolerance
          min = item.min
          max = item.max
          return true
        }
      })
      tolerance = tolerance || option.defaultSparseOpt.tolerance
      min = min || option.defaultSparseOpt.min
      max = max || option.defaultSparseOpt.max

      //console.log(linelength, tolerance, min, max)
      coors = fn(coors, { tolerance, min, max });
    }

    return typeof formatter == 'function' ? formatter(coors, value) : {
      points: coors,
      type: "LineString",
      value: value,
      projection: 'EPSG:4326'
    }
  }).filter(it => !!it)

  return dzxArray
}

function getLength(coors){
  let length = 0
  for (let i = 1, ii = coors.length - 1; i < ii; i++) {
    length += ol.sphere.WGS84.haversineDistance(coors[i - 1], coors[i]);
  }
  length /= 1000  //km
  return length
}

export function getMakePoint(data, formatter){
  if(!data)return [];
  data = data.trim().split("|");

  let makeArray = data.map(item => {
    if(!item)return '';

    let coors = item.split(':')
    //把最后一位的a,10,1提取出来
    let value = coors.pop()
    value = value.split(',')[1]

    let LonLatArr = coors[0].split(',').map(Number)
    if (-180 > LonLatArr[0] || LonLatArr[0] > 180 || -90 > LonLatArr[1] || LonLatArr[1] > 90){
      console.log('错误数据::' + LonLatArr)
      console.log(item)
      return ''
    }

    return typeof formatter == 'function' ? formatter(LonLatArr, value) : {
      points: LonLatArr,
      type: "Point",
      value: value,
      projection: 'EPSG:4326'
    }
  }).filter(it => !!it)

  return makeArray
}