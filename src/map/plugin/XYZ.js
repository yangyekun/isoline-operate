//计算某一范围内瓦块图片的坐标范围，即x,y与z的关系

//范围:-180 -- 180  -85 -- 85
//范围
var extent = [12913060.932019735, 3943186.0119100567, 12957588.728337044, 3988590.1390192555]
//原点:-180 -85（左下角）
var origin = [-20037508.342789244, 20037508.342789244]
//分辨率 从0级开始
var resolutions = [156543.03392804097, 78271.51696402048, 39135.75848201024, 19567.87924100512, 9783.93962050256, 4891.96981025128, 2445.98490512564, 1222.99245256282, 611.49622628141, 305.748113140705, 152.8740565703525, 76.43702828517625, 38.21851414258813, 19.109257071294063, 9.554628535647032, 4.777314267823516, 2.388657133911758, 1.194328566955879, 0.5971642834779395, 0.29858214173896974, 0.14929107086948487, 0.07464553543474244, 0.03732276771737122, 0.01866138385868561, 0.009330691929342804, 0.004665345964671402, 0.002332672982335701, 0.0011663364911678506, 0.0005831682455839253, 0.00029158412279196264, 0.00014579206139598132, 0.00007289603069799066, 0.00003644801534899533, 0.000018224007674497665, 0.000009112003837248832, 0.000004556001918624416, 0.000002278000959312208, 0.000001139000479656104, 5.69500239828052e-7, 2.84750119914026e-7, 1.42375059957013e-7, 7.11875299785065e-8, 3.559376498925325e-8]
//层级
//var zoom = 12

//瓦块图片大小
var tileSize = [256, 256]

function getXYZForZoom(zoom){
  var tileRange = getTileRangeForExtentAndResolution(zoom)
  var maxX = tileRange.maxX
  var minX = tileRange.minX

  var minY = tileRange.maxY * -1 - 1
  var maxY = tileRange.minY * -1 - 1

  //zoom
  return {
    zoom,
    minX,
    maxX,
    minY,
    maxY
  }
}

function getTileRangeForExtentAndResolution(zoom) {
  var tileCoord = [0, 0, -1];
  // 根据extent的左下角的计算瓦片坐标；
  getTileCoordForXYAndResolution_(zoom, extent[0], extent[1], false, tileCoord);
  var minX = tileCoord[1];
  var minY = tileCoord[2];
  // 根据extent的右上角的计算瓦片坐标；
  getTileCoordForXYAndResolution_(zoom, extent[2], extent[3], true, tileCoord);
  // 得到某个resolution级别下的瓦片范围（左下角瓦片坐标 - 右上角瓦片坐标）
  return createTileRange(minX, tileCoord[1], minY, tileCoord[2]);
 };

function getTileCoordForXYAndResolution_(zoom, x, y, reverseIntersectionPolicy, opt_tileCoord) {
  var adjustX = reverseIntersectionPolicy ? 0.5 : 0;
  var adjustY = reverseIntersectionPolicy ? 0 : 0.5;
  var xFromOrigin = Math.floor((x - origin[0]) / resolutions[zoom] + adjustX);
  var yFromOrigin = Math.floor((y - origin[1]) / resolutions[zoom] + adjustY);
  var tileCoordX = xFromOrigin / tileSize[0];
  var tileCoordY = yFromOrigin / tileSize[1];

  if (reverseIntersectionPolicy) {
    tileCoordX = Math.ceil(tileCoordX) - 1;
    tileCoordY = Math.ceil(tileCoordY) - 1;
  } else {
    tileCoordX = Math.floor(tileCoordX);
    tileCoordY = Math.floor(tileCoordY);
  }

  return createOrUpdate(zoom, tileCoordX, tileCoordY, opt_tileCoord);
};

function createTileRange(minX, maxX, minY, maxY) {
  return {
    minX: minX,
    maxX: maxX,
    minY: minY,
    maxY: maxY
  }
}

function createOrUpdate(z, x, y, opt_tileCoord) {
  if (opt_tileCoord !== undefined) {
      opt_tileCoord[0] = z;
      opt_tileCoord[1] = x;
      opt_tileCoord[2] = y;
      return opt_tileCoord
  } else
      return [z, x, y]
}



//根据xyz值反推经纬度
function getLngLatByXYZ(x, y, z){
  y = (y + 1) * -1

  //计算图片左下角经纬度
  var res = resolutions[z]

  var minX = res * tileSize[0] * x + origin[0]
  var maxX = res * tileSize[0] * (x + 1) + origin[0]
  var minY = res * tileSize[1] * y + origin[1]
  var maxY = res * tileSize[1] * (y + 1) + origin[1]

  //返回的数值为EPSG:3857坐标系下的经纬度
  //[左上角X, 左上角y, 右下角x, 右下角y]
  //var result = [minX, maxY, maxX, minY]
  //console.log(bounds(result, 'EPSG:3857', 'EPSG:4326'))

  var p1 = mercatorTolonlat(minX, maxY)
  var p2 = mercatorTolonlat(maxX, minY)
  var result = p1.concat(p2)
  //console.log(result)

  return result
}

function mercatorTolonlat(mercatorX, mercatorY){
  var x = mercatorX / 20037508.34 * 180;
  var y = mercatorY / 20037508.34 * 180;
  y = 180 / Math.PI * (2 * Math.atan(Math.exp( y * Math.PI / 180)) - Math.PI / 2);
  return [x, y]
}