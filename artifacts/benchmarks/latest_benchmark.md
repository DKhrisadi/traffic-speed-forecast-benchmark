| group     | model                            | dataset          |   mae_kmh |   rmse_kmh |   wape |   mase |   cov_80 |   train_s |   p95_ms |
|:----------|:---------------------------------|:-----------------|----------:|-----------:|-------:|-------:|---------:|----------:|---------:|
| hybrid    | hybrid_framework_custom_fusion   | pems_bay_5min_v1 |     3.576 |      7.935 | 0.0355 |  2.686 |  nan     |    2.632  |  467.134 |
| custom    | lightgbm_global                  | pems_bay_5min_v1 |     3.58  |      7.948 | 0.0356 |  2.689 |    0.755 |    2.6534 |  185.968 |
| baseline  | historical_mean                  | pems_bay_5min_v1 |     4.007 |      8.107 | 0.0398 |  3.01  |  nan     |    0.0472 |   61.262 |
| baseline  | persistence                      | pems_bay_5min_v1 |     5.052 |     13.012 | 0.0502 |  3.795 |  nan     |    0.0003 |   70.911 |
| framework | statsforecast_auto_theta         | pems_bay_5min_v1 |     5.442 |     13.16  | 0.0541 |  4.087 |    0.911 |    0.0043 |  763.381 |
| hybrid    | hybrid_framework_custom_residual | pems_bay_5min_v1 |     5.832 |     12.97  | 0.0579 |  4.381 |  nan     |    2.8727 |  247.108 |