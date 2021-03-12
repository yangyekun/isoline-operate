//三次B样条曲线方程 过点插值
//B样条曲线分为近似拟合和插值拟合，所谓近似拟合就是不过特征点，而插值拟合就是通过特征点，但是插值拟合需要经过反算得到控制点再拟合出过特征点的B样条曲线方程。

//coors = Basel_Spline(coors, 0.05);
/* 
intensity取值（0，0.5）
越接近0插值的点越多，插值后的线越平滑；越接近0.5插值的点越少， 一般建议取0.05
*/
function Basel_Spline(originPoint, intensity){
    //小于三个点时就不插值，直接返回；
    if(originPoint.length < 3){
        return originPoint
    }
    var curvePoint;
    intensity = intensity || 0.05
    if ( HeadTailSame(originPoint) ){
        originPoint.push( originPoint[0].slice() )
        curvePoint = createCurve_DoubleList_Close(originPoint, intensity)
    }else{
        curvePoint = createCurve_DoubleList_NotClose(originPoint, intensity)
    }
    return curvePoint
}

//闭合方法
function createCurve_DoubleList_Close(originPoint, intensity){
    var list = [
        originPoint[0].slice(),
        originPoint[1].slice(),
        originPoint[2].slice()
    ]
    var list2 = createCurve_DoubleList_NotClose(list, intensity);
    var count = list2.length;
    originPoint.push(originPoint[1].slice(), originPoint[2].slice());
    var list3 = createCurve_DoubleList_NotClose(originPoint, intensity);
    var endIndx = SearchFromTailToHead(list3, originPoint[0], count);
    return list3.slice(0, endIndx + 1)
}

//非闭合
function createCurve_DoubleList_NotClose(originPoint, intensity){
    var curvePoint = []
    var count = originPoint.length;
    var num = 0.55;
    var numArray = [];
    for (var i = 0; i < count; i++){
        var num2 = (i + 1) % count;
        numArray.push([
            (originPoint[i][0] + originPoint[num2][0]) / 2.0,
            (originPoint[i][1] + originPoint[num2][1]) / 2.0
        ])
    }
    var numArray2 = new Array(2 * count);
    var x = 0.0;
    var y = 0.0;
    for (var j = 0; j < count; j++){
        //var num2 = (j + 1) % count;
        var index = ((j + count) - 1) % count;
        x = (numArray[j][0] + numArray[index][0]) / 2.0;
        y = (numArray[j][1] + numArray[index][1]) / 2.0;
        x = originPoint[j][0] - x;
        y = originPoint[j][1] - y;
        var num11 = 2 * j;
        var num12 = (numArray[index][0] + x - originPoint[j][0]) * num;
        var num13 = (numArray[index][1] + y - originPoint[j][1]) * num;
        numArray2[num11] = [
            originPoint[j][0] + num12,
            originPoint[j][1] + num13
        ];

        var num14 = (num11 + 1) % (2 * count);
        num12 = (numArray[j][0] + x - originPoint[j][0]) * num;
        num13 = (numArray[j][1] + y - originPoint[j][1]) * num;
        numArray2[num14] = [
            originPoint[j][0] + num12,
            originPoint[j][1] + num13
        ];
    }
    var controlP = new Array(4);
    var numArray6 = new Array(4);
    for (var k = 0; k < (count - 1); k++){
        controlP[0] = originPoint[k][0];
        numArray6[0] = originPoint[k][1];
        var num18 = 2 * k;
        controlP[1] = numArray2[num18 + 1][0];
        numArray6[1] = numArray2[num18 + 1][1];
        var num19 = (num18 + 2) % (2 * count);
        controlP[2] = numArray2[num19][0];
        numArray6[2] = numArray2[num19][1];
        var num20 = (k + 1) % count;
        controlP[3] = originPoint[num20][0];
        numArray6[3] = originPoint[num20][1];
        var uu = 1.0;
        while (uu >= 0.0){
            curvePoint.push([
                bezier3func(uu, controlP),
                bezier3func(uu, numArray6)
            ])
            uu -= intensity
        }
    }
    curvePoint.push(originPoint[count - 1]);
    return curvePoint
}

function HeadTailSame(originPoint){
    var num = originPoint.length - 1;
    return originPoint[0][0] == originPoint[num][0] && originPoint[0][1] == originPoint[num][1]
}

function bezier3func(uu, controlP){
    var num = controlP[0] * uu * uu * uu;
    var num2 = 3.0 * controlP[1] * uu * uu * (1.0 - uu);
    var num3 = 3.0 * controlP[2] * uu * (1.0 - uu) * (1.0 - uu);
    var num4 = controlP[3] * (1.0 - uu) * (1.0 - uu) * (1.0 - uu);
    return num + num2 + num3 + num4;
}

function SearchFromTailToHead(curvePoint, point, finishSearchIndx){
    var num = finishSearchIndx / 2;
    var num2 = curvePoint.length - 1;
    var num3 = Math.abs(curvePoint[num2][0] - point[0]) + Math.abs(curvePoint[num2][1] - point[1]);
    var num4 = num2;
    var num5 = 0;
    var num6 = 0.0;
    for (num5 = num2 - 1; num5 >= num; num5--){
        num6 = Math.abs(curvePoint[num5][0] - point[0]) + Math.abs(curvePoint[num5][1] - point[1]);
        if (num3 > num6){
            num3 = num6;
            num4 = num5;
        }
    }
    return num4;
}

export default Basel_Spline