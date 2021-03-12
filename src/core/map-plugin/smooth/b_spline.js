//三次B样条曲线方程 不过点插值
//B样条由一系列控制点决定，但是B样条不会经过其控制点。
//对于分段Bezier曲线，不同的曲线段相互独立，移动控制点只会影响其所在的Bezier曲线段，而其他的Bezier曲线段都不会改变，甚至所有关于Bezier曲线的算法可以同样地适用于分段Bezier曲线。

//B样条曲线分为近似拟合和插值拟合，所谓近似拟合就是不过特征点，而插值拟合就是通过特征点，但是插值拟合需要经过反算得到控制点再拟合出过特征点的B样条曲线方程。

//coors = B_Spline_multi_points(coors, 5);
/* 
intensity取值（0 - ）: 插值的点数
值越大插值的点越多，插值后的线越平滑；值越小插值的点越少， 一般建议取5
*/

function B_Spline_multi_points(originPoint, intensity){
    //小于三个点时就不插值，直接返回；
    if(originPoint.length < 3){
        return originPoint
    }
    var curvePoint;
    intensity = intensity || 0.05
    if ( HeadTailSame(originPoint) ){
        originPoint.push( originPoint[0].slice() )
        curvePoint = B_Spline_multi_points_Close(originPoint, intensity)
    }else{
        curvePoint = B_Spline_multi_points_Not_Close(originPoint, intensity)
    }
    return curvePoint
}

//闭合方法
function  B_Spline_multi_points_Close(SourceArray, pnum) {
    var tmctlx = new Array(3), tmctly = new Array(3);

    var curvePoint = []
    var count = SourceArray.length
    for (var i = 0; i < count - 2; i++) {
        tmctlx[0] = SourceArray[i][0];
        tmctly[0] = SourceArray[i][1];
        tmctlx[1] = SourceArray[i + 1][0];
        tmctly[1] = SourceArray[i + 1][1];
        tmctlx[2] = SourceArray[i + 2][0];
        tmctly[2] = SourceArray[i + 2][1];
        curvePoint = curvePoint.concat(B_Spline_3_points(tmctlx, tmctly, pnum));
    }
    tmctlx[0] = SourceArray[count - 2][0];
    tmctly[0] = SourceArray[count - 2][1];
    tmctlx[1] = SourceArray[count - 1][0];
    tmctly[1] = SourceArray[count - 1][1];
    tmctlx[2] = SourceArray[1][0];
    tmctly[2] = SourceArray[1][1];

    curvePoint = curvePoint.concat(B_Spline_3_points(tmctlx, tmctly, pnum));
    return curvePoint
}

//非闭合
function B_Spline_multi_points_Not_Close(SourceArray, pnum){
    var tmctlx = new Array(3), tmctly =new Array(3);

    var curvePoint = [SourceArray[0]];//加上第一个
    var count = SourceArray.length;

    for (var i = 0; i < count - 2; i++){
        tmctlx[0] = SourceArray[i][0];
        tmctly[0] = SourceArray[i][1];
        tmctlx[1] = SourceArray[i + 1][0];
        tmctly[1] = SourceArray[i + 1][1];
        tmctlx[2] = SourceArray[i + 2][0];
        tmctly[2] = SourceArray[i + 2][1];
        curvePoint = curvePoint.concat(B_Spline_3_points(tmctlx, tmctly, pnum));
    }
    var  lastindx = SourceArray.length - 1;
    curvePoint.push(SourceArray[lastindx]);//加上最后一个
    return curvePoint
}

//根据3点进行B样条插值
function B_Spline_3_points(tmctlx, tmctly, pnum) {
    var curvePoint = []
    var  tstep = 1.0 / (pnum - 1), t, f1, f2, f3;
    var bx, by;
    for (var i = 0; i < pnum; i++) {
        t = i * tstep;
        f1 = 0.5 * (t - 1) * (t - 1);
        f2 = 0.5 * ((-2) * t * t + 2 * t + 1);
        f3 = 0.5 * t * t;
        bx = f1 * tmctlx[0]+ f2 * tmctlx[1] + f3 * tmctlx[2];
        by = f1 * tmctly[0] + f2 * tmctly[1] + f3 * tmctly[2];
        curvePoint.push([bx, by])
    }
    return curvePoint
}

function HeadTailSame(originPoint){
    var num = originPoint.length - 1;
    return originPoint[0][0] == originPoint[num][0] && originPoint[0][1] == originPoint[num][1]
}

export default B_Spline_multi_points