| group     | model                                       | dataset          |   mae_kmh |   rmse_kmh |   wape |   mase |   cov_80 |   train_s |   p95_ms |
|:----------|:--------------------------------------------|:-----------------|----------:|-----------:|-------:|-------:|---------:|----------:|---------:|
| hybrid    | hybrid_ensemble_historical_mean_persistence | pems_bay_5min_v1 |     3.443 |      7.709 | 0.0342 |  2.586 |  nan     |    2.6893 |  299.747 |
| custom    | lightgbm_global                             | pems_bay_5min_v1 |     3.58  |      7.948 | 0.0356 |  2.689 |    0.755 |    2.6798 |  185.385 |
| baseline  | historical_mean                             | pems_bay_5min_v1 |     4.007 |      8.107 | 0.0398 |  3.01  |  nan     |    0.0277 |   61.821 |
| baseline  | persistence                                 | pems_bay_5min_v1 |     5.052 |     13.012 | 0.0502 |  3.795 |  nan     |    0.0002 |   70.187 |
| framework | statsforecast_auto_theta                    | pems_bay_5min_v1 |     5.442 |     13.16  | 0.0541 |  4.087 |    0.911 |    0.0045 |  735.76  |
| hybrid    | hybrid_residual_historical_mean             | pems_bay_5min_v1 |     6.642 |     13.004 | 0.066  |  4.989 |  nan     |    1.7218 |  145.692 |
| baseline  | seasonal_naive_288                          | pems_bay_5min_v1 |     7.666 |     16.427 | 0.0762 |  5.758 |  nan     |    0.004  |   88.641 |